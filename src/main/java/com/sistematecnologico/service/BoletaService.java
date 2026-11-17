package com.sistematecnologico.service;

import com.lowagie.text.*;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;
import com.lowagie.text.pdf.draw.LineSeparator;
import com.sistematecnologico.entity.DetallePedido;
import com.sistematecnologico.entity.Pedido;
import com.sistematecnologico.entity.Boleta;
import com.sistematecnologico.exception.ReglaNegocioException;
import com.sistematecnologico.repository.BoletaRepository;
import com.sistematecnologico.repository.ConfiguracionRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;

@Service
public class BoletaService {

    private static final DateTimeFormatter FECHA_FMT = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
    private final BoletaRepository boletaRepository;
    private final ConfiguracionRepository configuracionRepository;

    public BoletaService(BoletaRepository boletaRepository, ConfiguracionRepository configuracionRepository) {
        this.boletaRepository = boletaRepository;
        this.configuracionRepository = configuracionRepository;
    }

    @Transactional(readOnly = true)
    public Boleta obtenerPorPedido(Long pedidoId) {
        return boletaRepository.findByPedidoId(pedidoId)
                .orElseThrow(() -> new ReglaNegocioException("La boleta aun no esta disponible para este pedido"));
    }

    @Transactional
    public Boleta generarParaPedido(Pedido pedido) {
        return boletaRepository.findByPedidoId(pedido.getId()).orElseGet(() -> {
            String numero = generarNumero(pedido);
            byte[] pdf = construirPdf(pedido, numero);
            LocalDateTime fecha = pedido.getFechaPago() != null ? pedido.getFechaPago() : LocalDateTime.now();
            Boleta boleta = Boleta.builder()
                    .numeroBoleta(numero)
                    .pedido(pedido)
                    .fechaEmision(fecha)
                    .total(pedido.getTotal() != null ? pedido.getTotal() : BigDecimal.ZERO)
                    .metodoPago(pedido.getMetodoPago() != null ? pedido.getMetodoPago().name() : "PAGO_WEB")
                    .pdfContenido(pdf)
                    .build();
            return boletaRepository.save(boleta);
        });
    }

    private String generarNumero(Pedido pedido) {
        return String.format("B001-%08d", pedido.getId());
    }

    private byte[] construirPdf(Pedido pedido, String numeroBoleta) {
        try (ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
            Document document = new Document(PageSize.A4, 36, 36, 36, 36);
            PdfWriter.getInstance(document, baos);
            document.open();

            Font titulo = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 18, new Color(17, 24, 39));
            Font subtitulo = FontFactory.getFont(FontFactory.HELVETICA, 10, new Color(107, 114, 128));
            Font label = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, new Color(55, 65, 81));
            Font texto = FontFactory.getFont(FontFactory.HELVETICA, 10, new Color(17, 24, 39));
            Font headerTabla = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 10, Color.WHITE);

            String nombreTienda = "TechStore";
            String direccion = "";
            String telefono = "";
            String email = "";
            try {
                var cfg = configuracionRepository.findById(1L).orElse(null);
                if (cfg != null) {
                    if (cfg.getNombreTienda() != null && !cfg.getNombreTienda().isBlank()) nombreTienda = cfg.getNombreTienda();
                    direccion = cfg.getDireccion() == null ? "" : cfg.getDireccion();
                    telefono = cfg.getTelefono() == null ? "" : cfg.getTelefono();
                    email = cfg.getEmailContacto() == null ? "" : cfg.getEmailContacto();
                }
            } catch (Exception ignored) { }

            Paragraph pTitulo = new Paragraph(nombreTienda, titulo);
            pTitulo.setAlignment(Element.ALIGN_CENTER);
            document.add(pTitulo);

            StringBuilder contacto = new StringBuilder();
            if (!direccion.isBlank()) contacto.append(direccion);
            if (!telefono.isBlank()) { if (contacto.length() > 0) contacto.append(" | "); contacto.append("Tel: ").append(telefono); }
            if (!email.isBlank()) { if (contacto.length() > 0) contacto.append(" | "); contacto.append(email); }
            if (contacto.length() > 0) {
                Paragraph pContacto = new Paragraph(contacto.toString(), subtitulo);
                pContacto.setAlignment(Element.ALIGN_CENTER);
                pContacto.setSpacingAfter(8f);
                document.add(pContacto);
            }

            Paragraph pComprobante = new Paragraph("BOLETA DE VENTA", FontFactory.getFont(FontFactory.HELVETICA_BOLD, 13, new Color(37, 99, 235)));
            pComprobante.setAlignment(Element.ALIGN_CENTER);
            document.add(pComprobante);
            Paragraph pNumero = new Paragraph("Nro: " + numeroBoleta, label);
            pNumero.setAlignment(Element.ALIGN_CENTER);
            pNumero.setSpacingAfter(10f);
            document.add(pNumero);

            document.add(new LineSeparator());
            document.add(Chunk.NEWLINE);

            PdfPTable info = new PdfPTable(2);
            info.setWidthPercentage(100);
            info.setWidths(new float[]{1.2f, 2f});
            addInfo(info, "Pedido Nro:", String.valueOf(pedido.getId()), label, texto);
            addInfo(info, "Fecha y hora de pago:", pedido.getFechaPago() != null ? pedido.getFechaPago().format(FECHA_FMT) : "-", label, texto);
            addInfo(info, "Cliente:", pedido.getUsuario().getNombre() + " " + pedido.getUsuario().getApellido(), label, texto);
            addInfo(info, "Email:", pedido.getUsuario().getEmail(), label, texto);
            String metodo = pedido.getMetodoPago() != null ? pedido.getMetodoPago().name().replace('_', ' ') : "-";
            addInfo(info, "Metodo de pago:", metodo, label, texto);
            addInfo(info, "Estado:", "PAGADO", label, texto);
            document.add(info);

            document.add(Chunk.NEWLINE);

            PdfPTable tabla = new PdfPTable(4);
            tabla.setWidthPercentage(100);
            tabla.setWidths(new float[]{4f, 1.2f, 1.8f, 1.8f});
            addHeader(tabla, "Producto", headerTabla);
            addHeader(tabla, "Cant.", headerTabla);
            addHeader(tabla, "P. Unit.", headerTabla);
            addHeader(tabla, "Subtotal", headerTabla);
            for (DetallePedido d : pedido.getDetalles()) {
                addCell(tabla, d.getProducto().getNombre(), texto, Element.ALIGN_LEFT);
                addCell(tabla, String.valueOf(d.getCantidad()), texto, Element.ALIGN_CENTER);
                addCell(tabla, money(d.getPrecioUnitario()), texto, Element.ALIGN_RIGHT);
                addCell(tabla, money(d.getSubtotal()), texto, Element.ALIGN_RIGHT);
            }
            document.add(tabla);

            document.add(Chunk.NEWLINE);
            PdfPTable totales = new PdfPTable(2);
            totales.setWidthPercentage(40);
            totales.setHorizontalAlignment(Element.ALIGN_RIGHT);
            totales.setWidths(new float[]{1.5f, 1.5f});
            BigDecimal subtotal = pedido.getDetalles().stream()
                    .map(DetallePedido::getSubtotal).reduce(BigDecimal.ZERO, BigDecimal::add);
            BigDecimal descuento = pedido.getDescuento() != null ? pedido.getDescuento() : BigDecimal.ZERO;
            addTotal(totales, "Subtotal:", money(subtotal), texto, label);
            if (descuento.compareTo(BigDecimal.ZERO) > 0) {
                addTotal(totales, "Descuento:", "- " + money(descuento), texto, label);
            }
            addTotal(totales, "Total pagado:", money(pedido.getTotal()), label, label);
            document.add(totales);

            document.add(Chunk.NEWLINE);
            Paragraph nota = new Paragraph("Comprobante interno de venta - TechStore. Documento no valido como boleta electronica ante SUNAT.",
                    FontFactory.getFont(FontFactory.HELVETICA_OBLIQUE, 8, new Color(107, 114, 128)));
            nota.setAlignment(Element.ALIGN_CENTER);
            document.add(nota);

            document.close();
            return baos.toByteArray();
        } catch (Exception e) {
            throw new ReglaNegocioException("No se pudo generar la boleta en PDF");
        }
    }

    private void addInfo(PdfPTable table, String k, String v, Font label, Font value) {
        PdfPCell c1 = new PdfPCell(new Phrase(k, label));
        c1.setBorder(Rectangle.NO_BORDER);
        c1.setPadding(4f);
        PdfPCell c2 = new PdfPCell(new Phrase(v == null ? "-" : v, value));
        c2.setBorder(Rectangle.NO_BORDER);
        c2.setPadding(4f);
        table.addCell(c1);
        table.addCell(c2);
    }

    private void addHeader(PdfPTable table, String text, Font font) {
        PdfPCell cell = new PdfPCell(new Phrase(text, font));
        cell.setBackgroundColor(new Color(37, 99, 235));
        cell.setPadding(6f);
        cell.setHorizontalAlignment(Element.ALIGN_CENTER);
        table.addCell(cell);
    }

    private void addCell(PdfPTable table, String text, Font font, int align) {
        PdfPCell cell = new PdfPCell(new Phrase(text == null ? "" : text, font));
        cell.setPadding(5f);
        cell.setHorizontalAlignment(align);
        table.addCell(cell);
    }

    private void addTotal(PdfPTable table, String k, String v, Font kf, Font vf) {
        PdfPCell c1 = new PdfPCell(new Phrase(k, kf));
        c1.setBorder(Rectangle.NO_BORDER);
        c1.setHorizontalAlignment(Element.ALIGN_RIGHT);
        c1.setPadding(3f);
        PdfPCell c2 = new PdfPCell(new Phrase(v, vf));
        c2.setBorder(Rectangle.NO_BORDER);
        c2.setHorizontalAlignment(Element.ALIGN_RIGHT);
        c2.setPadding(3f);
        table.addCell(c1);
        table.addCell(c2);
    }

    private String money(BigDecimal value) {
        if (value == null) return "S/ 0.00";
        return String.format("S/ %.2f", value);
    }
}