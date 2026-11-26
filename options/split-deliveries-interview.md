# Entregas parciales · Guion para quien entrevista

**Etapa 1. Trabajo en casa, 45–60 minutos.** Envía solo la carpeta [split-deliveries](../candidates/split-deliveries/). Pide que devuelva código, pruebas y una explicación breve. La consigna supone un solo operador. Los reintentos de la etapa 2 son un requisito nuevo.

**Qué evaluamos.** ¿Puede la persona traducir una regla de negocio a datos que se puedan consultar? Importan dos hechos distintos: cuántas unidades se pidieron y cuántas llegaron en cada entrega. Una cifra final correcta puede esconder una entrega duplicada o una fila guardada por error.

## Antes de la entrevista

Ejecuta las pruebas e identifica dónde se decide aceptar la entrega. Una solución de referencia guarda una fila por llegada. Busca el pedido, suma las entregas de ese pedido (cero si aún no hay filas) y resta esa suma de la cantidad pedida. Valida la nueva cantidad antes de insertar. Si cabe, inserta una fila y devuelve el saldo anterior menos la llegada. Una solución con saldo almacenado también sirve si conserva el historial y mantiene ambos datos coherentes.

## Etapa 2. Conversación de 20 minutos

| Tiempo | Pregunta para hacer en voz alta | Qué observar o preguntar después |
|---|---|---|
| 0–4 min | «Muéstrame cómo pasa el pedido 17 de diez unidades pendientes a seis cuando llegan cuatro. ¿Qué queda guardado?» | Sigue la llamada desde la entrada hasta la fila insertada. Comprueba que el pedido original sigue indicando diez. Pide que señale la prueba que detectaría una pérdida de historial. |
| 4–8 min | «Ya recibimos cuatro y cinco. El operador escribe dos por error. Después corrige y escribe uno. ¿Qué ve en cada paso?» | El primer intento falla sin dejar fila. El segundo devuelve cero. Pide que enseñe cómo comprobarlo en SQLite y si una entrega del pedido 18 afectaría el cálculo. |
| 8–15 min | «Ahora el escáner reenvía una entrega si pierde la respuesta. Envía dos veces el mismo mensaje de cuatro unidades. Mañana llega otra caja legítima de cuatro. ¿Cómo distinguirías los casos?» | Dale tiempo para cambiar el contrato. Si se atasca, pregunta qué dato puede crear el escáner antes de enviar. Busca un identificador estable de entrega y una restricción de unicidad. Deducir duplicados por cantidad descartaría la segunda caja real. |
| 15–20 min | «Escribe una prueba para tu nuevo contrato. ¿Qué harías si se reutiliza el identificador con otra cantidad?» | Con diez unidades pedidas, A por cuatro deja seis, repetir A mantiene una fila y B por cuatro deja dos. Reutilizar A con otros datos debe producir un conflicto sin cambiar el historial. Acuerda qué devuelve un reintento después de B: si promete el resultado original, debe poder recuperarlo. |

**Cómo cerrar.** Pide a la persona que señale qué cambiaría en su entrega para implementar la prueba nueva. Registra por separado si resolvió el saldo y la persistencia en casa y si pudo definir una identidad estable en la conversación. Acepta otras soluciones si explican cómo sobreviven al caso de una respuesta perdida después de guardar.

## Fragmentos de referencia

Esta función corresponde a la primera etapa, con un solo operador. Para un pedido de diez, tras recibir cuatro y cinco, intentar recibir dos lanza un error antes de insertar. Una última unidad deja el saldo en cero.

```ts
function recordDelivery(db: DatabaseSync, orderId: number, quantity: number): number {
  if (!Number.isSafeInteger(quantity) || quantity <= 0) {
    throw new Error('Quantity must be a positive safe integer');
  }

  const order = db.prepare(`
    SELECT ordered_quantity - (
      SELECT COALESCE(SUM(quantity), 0) FROM deliveries WHERE order_id = orders.id
    ) AS remaining
    FROM orders WHERE id = ?
  `).get(orderId);
  if (!order) throw new Error('Order does not exist');
  const remaining = Number(order.remaining);
  if (quantity > remaining) throw new Error('Delivery exceeds the outstanding quantity');

  db.prepare('INSERT INTO deliveries (order_id, quantity) VALUES (?, ?)').run(orderId, quantity);
  return remaining - quantity;
}
```

Para la segunda etapa, una tabla de recibos puede guardar el resultado original en la misma transacción que la entrega. Este ejemplo supone que el escáner genera un ID único por pedido antes del primer envío.

```sql
CREATE TABLE delivery_receipts (
  order_id INTEGER NOT NULL REFERENCES orders(id),
  delivery_id TEXT NOT NULL,
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  remaining_after INTEGER NOT NULL CHECK (remaining_after >= 0),
  PRIMARY KEY (order_id, delivery_id)
);
```

Dentro de una transacción SQLite iniciada con `BEGIN IMMEDIATE`, busca primero `(order_id, delivery_id)`. Si existe y coincide la cantidad, devuelve `remaining_after`. Si la cantidad cambió, rechaza el reintento. Si el ID es nuevo, llama a `recordDelivery`, inserta el recibo con el saldo devuelto y confirma ambas escrituras juntas. Revierte la transacción si alguna falla. Así, después de recibir A por cuatro y B por cuatro, repetir A devuelve seis y el saldo actual sigue siendo dos.
