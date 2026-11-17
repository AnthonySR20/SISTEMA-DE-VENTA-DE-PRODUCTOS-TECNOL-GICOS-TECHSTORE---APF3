package com.sistematecnologico.entity;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter(autoApply = true)
public class EstadoPedidoConverter implements AttributeConverter<EstadoPedido, String> {

    @Override
    public String convertToDatabaseColumn(EstadoPedido attribute) {
        return attribute == null ? null : attribute.name();
    }

    @Override
    public EstadoPedido convertToEntityAttribute(String dbData) {
        if (dbData == null) return null;
        return switch (dbData) {
            case "PAGADO" -> EstadoPedido.ENTREGADO;
            default -> EstadoPedido.valueOf(dbData);
        };
    }
}
