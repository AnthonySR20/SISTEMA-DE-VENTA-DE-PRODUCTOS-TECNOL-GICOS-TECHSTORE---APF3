-- ============================================================================
-- TechStore - Sistema de Venta de Productos Tecnologicos
-- DDL PostgreSQL de referencia (actualizado al flujo presencial: pedido + pago + boleta).
-- El proyecto usa `spring.jpa.hibernate.ddl-auto=update` y puede evolucionar el esquema
-- automaticamente; este script es evidencia/referencia documental (no borra datos).
-- Las contrasenas se almacenan SOLO como hash BCrypt (nunca en texto plano).
-- ============================================================================

CREATE TABLE IF NOT EXISTS usuarios (
    id              BIGSERIAL PRIMARY KEY,
    nombre          VARCHAR(80)  NOT NULL,
    apellido        VARCHAR(80)  NOT NULL,
    email           VARCHAR(150) NOT NULL UNIQUE,
    password        VARCHAR(100) NOT NULL,
    promocion_disponible BOOLEAN NOT NULL DEFAULT FALSE,
    activo          BOOLEAN      NOT NULL DEFAULT TRUE,
    rol             VARCHAR(20)  NOT NULL CHECK (rol IN ('ADMIN', 'CLIENTE')),
    fecha_registro  TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS categorias (
    id          BIGSERIAL PRIMARY KEY,
    nombre      VARCHAR(80)  NOT NULL UNIQUE,
    descripcion VARCHAR(255),
    padre_id    BIGINT REFERENCES categorias(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS productos (
    id           BIGSERIAL PRIMARY KEY,
    nombre       VARCHAR(120)  NOT NULL,
    descripcion  VARCHAR(500),
    precio       NUMERIC(12,2) NOT NULL CHECK (precio >= 0),
    stock        INTEGER       NOT NULL DEFAULT 0 CHECK (stock >= 0),
    marca        VARCHAR(80),
    imagen_url   VARCHAR(500),
    activo       BOOLEAN       NOT NULL DEFAULT TRUE,
    categoria_id BIGINT        NOT NULL REFERENCES categorias(id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS pedidos (
    id                    BIGSERIAL PRIMARY KEY,
    usuario_id            BIGINT        NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
    fecha                 TIMESTAMP     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    estado                VARCHAR(30)   NOT NULL DEFAULT 'PENDIENTE'
                          CHECK (estado IN ('PENDIENTE','ACEPTADO','EN_PREPARACION','LISTO_PARA_RECOGER','ENTREGADO','CANCELADO')),
    estado_pago           VARCHAR(20)   NOT NULL DEFAULT 'PENDIENTE' CHECK (estado_pago IN ('PENDIENTE','PAGADO')),
    metodo_pago           VARCHAR(30)   DEFAULT 'PAGO_PRESENCIAL'
                          CHECK (metodo_pago IN ('YAPE','PLIN','TARJETA','TRANSFERENCIA','CONTRA_ENTREGA','PAGO_PRESENCIAL')),
    fecha_pago            TIMESTAMP,
    fecha_entrega         TIMESTAMP,
    admin_confirmo_pago_id BIGINT REFERENCES usuarios(id) ON DELETE SET NULL,
    descuento             NUMERIC(12,2) NOT NULL DEFAULT 0,
    total                 NUMERIC(12,2) NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS detalles_pedido (
    id              BIGSERIAL PRIMARY KEY,
    pedido_id       BIGINT        NOT NULL REFERENCES pedidos(id) ON DELETE CASCADE,
    producto_id     BIGINT        NOT NULL REFERENCES productos(id) ON DELETE RESTRICT,
    cantidad        INTEGER       NOT NULL CHECK (cantidad > 0),
    precio_unitario NUMERIC(12,2) NOT NULL,
    subtotal        NUMERIC(12,2) NOT NULL,
    descuento       NUMERIC(12,2) DEFAULT 0
);

CREATE TABLE IF NOT EXISTS boletas (
    id            BIGSERIAL PRIMARY KEY,
    numero_boleta VARCHAR(30)   NOT NULL UNIQUE,
    pedido_id     BIGINT        NOT NULL UNIQUE REFERENCES pedidos(id) ON DELETE CASCADE,
    fecha_emision TIMESTAMP     NOT NULL,
    total         NUMERIC(12,2) NOT NULL,
    metodo_pago   VARCHAR(30)   NOT NULL,
    pdf_contenido BYTEA         NOT NULL
);

CREATE TABLE IF NOT EXISTS movimientos_inventario (
    id                   BIGSERIAL PRIMARY KEY,
    producto_id          BIGINT      NOT NULL REFERENCES productos(id) ON DELETE RESTRICT,
    tipo                 VARCHAR(20) NOT NULL,
    cantidad             INTEGER     NOT NULL,
    stock_anterior       INTEGER     NOT NULL,
    stock_nuevo          INTEGER     NOT NULL,
    motivo               VARCHAR(255),
    referencia_pedido_id BIGINT,
    fecha                TIMESTAMP   NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_productos_categoria ON productos(categoria_id);
CREATE INDEX IF NOT EXISTS idx_productos_activo     ON productos(activo);
CREATE INDEX IF NOT EXISTS idx_pedidos_usuario      ON pedidos(usuario_id);
CREATE INDEX IF NOT EXISTS idx_pedidos_estado       ON pedidos(estado);
CREATE INDEX IF NOT EXISTS idx_pedidos_estado_pago  ON pedidos(estado_pago);
CREATE INDEX IF NOT EXISTS idx_detalles_producto    ON detalles_pedido(producto_id);

-- Compatibilidad para pedidos historicos (si existieran con el modelo anterior):
-- UPDATE pedidos SET estado = 'ENTREGADO', estado_pago = 'PAGADO' WHERE estado = 'PAGADO';
-- UPDATE pedidos SET estado_pago = 'PENDIENTE' WHERE estado_pago IS NULL;
-- UPDATE pedidos SET metodo_pago = 'PAGO_PRESENCIAL' WHERE metodo_pago IS NULL;

-- Datos de ejemplo: ver DataInitializer/seed del proyecto. (Script de seed original omitido aqui por brevedad.)
