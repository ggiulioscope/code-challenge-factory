import type { CartSnapshot } from "../shop/cart.ts";

const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const usd = (cents: number) => dollars.format(cents / 100);

export function CartPanel({ cart, editing, onClear, onDelete }: {
  cart: CartSnapshot | null;
  editing: boolean;
  onClear: () => void;
  onDelete: (sku: string) => void;
}) {
  return (
    <aside className="cart" aria-labelledby="cart-heading">
      <div className="panel-header">
        <h2 id="cart-heading">Your cart</h2>
        {Boolean(cart?.lines.length) && <button type="button" disabled={editing} onClick={onClear}>Clear cart</button>}
      </div>
      <div className="cart-content" aria-live="polite">
        {!cart && <p className="muted">Loading cart…</p>}
        {cart?.lines.length === 0 && <p className="muted">Your cart is empty.</p>}
        {cart && cart.lines.length > 0 && (
          <ul className="cart-lines">
            {cart.lines.map((line) => (
              <li key={line.sku} className="cart-line">
                <div><strong>{line.name}</strong><div className="muted">{line.quantity} × {usd(line.unitPriceCents)}</div></div>
                <strong>{usd(line.lineTotalCents)}</strong>
                <button type="button" className="delete-line" aria-label={`Delete ${line.name}`} disabled={editing} onClick={() => onDelete(line.sku)}>Delete</button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {cart && <div className="cart-total"><span>Total <small>USD</small></span><strong>{usd(cart.totalCents)}</strong></div>}
    </aside>
  );
}
