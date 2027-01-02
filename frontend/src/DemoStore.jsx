import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import campaign from "./campaign.webp";
import images from "./products.webp";
import font from "../../minimart/frontend/src/archivo.woff2";
import styles from "../../minimart/frontend/src/shop.css?raw";
const css =
  styles.replace("./archivo.woff2", font).replace("./products.webp", images) +
  `
body{margin:0}header{padding:12px 4%}.hero{display:grid;grid-template-columns:1.05fr 1fr;padding:0;min-height:0;gap:0}.hero .copy{padding:14px 9%}.copy small{font-size:9px}.hero h1{font-size:clamp(32px,9vw,68px);margin:10px 0}.hero img{height:100%;min-height:140px;max-height:240px;object-fit:cover}.copy p{display:none}.copy .cta{font-size:12px;padding:9px 14px}#shop{padding-block:15px}.oops,.delay{padding:12px;text-align:center;background:#ffe9b7;border-radius:15px}.oops p{margin:6px 0}.oops .cta{padding:6px 14px}.delay button{text-decoration:underline}.title h2{font-size:24px}#shop .title input{width:46%;padding:8px}.filters{margin:9px 0;flex-wrap:wrap}.grid{grid-template-columns:repeat(3,minmax(0,1fr))}dialog{max-height:95vh;overflow:auto}dialog article{padding:12px}dialog .photo{max-width:145px;margin:auto}@media(max-width:440px){.grid{grid-template-columns:repeat(2,minmax(0,1fr))}.copy small{display:none}.hero .cta{font-size:11px;padding:6px}.brand{font-size:22px}header nav{gap:6px}.filters button{padding:5px 7px}}
`;
export default function Store(props) {
  const [doc, set] = useState(null),
    [big, expand] = useState(false);
  useEffect(() => {
    doc?.defaultView.scrollTo(0, 0);
  }, [doc, props.available, props.slow]);
  return (
    <>
      <div className={big ? "viewShop largeShop" : "viewShop"}>
        <button className="expandShop" onClick={() => expand(!big)}>
          {big ? "Back to lab" : "Expand shop ↗"}
        </button>
        <iframe
          title="MiniMart interactive store"
          srcDoc="<!doctype html><html lang='en'><head><title>MiniMart</title></head><body></body></html>"
          onLoad={(e) => set(e.currentTarget.contentDocument)}
        />
        {doc &&
          createPortal(
            <>
              <style>{css}</style>
              <Storefront {...props} />
            </>,
            doc.body,
          )}
      </div>
    </>
  );
}
const products = [
  ["Overtime jersey", 1299, "Clothing", "Chilli red"],
  ["All Star cap", 599, "Accessories", "Midnight"],
  ["Daydream headphones", 2499, "Tech", "Oat milk"],
  ["Circuit runners", 2799, "Shoes", "Silver"],
  ["Sling bag", 899, "Accessories", "Cobalt"],
  ["Cherry tee", 799, "Clothing", "Butter"],
  ["Oval shades", 699, "Accessories", "Black"],
  ["Wide leg jeans", 1699, "Clothing", "Stonewash"],
  ["Pocket digicam", 3999, "Tech", "Cherry"],
].map(([name, price, category, color], id) => ({
  id,
  name,
  price,
  category,
  color,
}));

const money = (n) => "₹" + n.toLocaleString("en-IN");
function Photo({ id }) {
  return (
    <div
      className="photo"
      style={{
        backgroundPosition:
          (id % 3) * 50 + "% " + Math.floor(id / 3) * 50 + "%",
      }}
    />
  );
}
function Storefront({ available, slow, delay }) {
  const [retry, reload] = useState(0);
  const [pending, loading] = useState(true);
  const [bag, update] = useState([]);
  const [query, search] = useState("");
  const [category, select] = useState("All");
  const [panel, open] = useState("");
  const [item, pick] = useState(products[0]);
  const [size, fit] = useState("");
  const modal = useRef(null);
  const input = useRef(null);
  const count = bag.reduce((sum, line) => sum + line.qty, 0);
  const total = bag.reduce(
    (sum, line) => sum + products[line.id].price * line.qty,
    0,
  );
  const sizes =
    item.category === "Clothing"
      ? ["XS", "S", "M", "L", "XL"]
      : item.category === "Shoes"
        ? ["UK 4", "UK 5", "UK 6", "UK 7", "UK 8", "UK 9"]
        : [];
  const visible = products.filter(
    (p) =>
      (category === "All" || p.category === category) &&
      [p.name, p.color, p.category]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  useEffect(() => {
    loading(true);
    open("");
    reset();
    const t = setTimeout(() => loading(false), delay);
    return () => clearTimeout(t);
  }, [available, slow, retry, delay]);
  useEffect(() => {
    if (panel) {
      modal.current.showModal();
      modal.current.scrollTop = 0;
    } else modal.current.close();
  }, [panel]);
  function change(id, variant, delta) {
    update((old) => {
      const match = (row) => row.id === id && row.size === variant;
      if (!old.some(match)) return [...old, { id, size: variant, qty: 1 }];
      return old
        .map((row) => (match(row) ? { ...row, qty: row.qty + delta } : row))
        .filter((row) => row.qty > 0);
    });
  }
  function jump(e) {
    e.preventDefault();
    reset();
    e.currentTarget.ownerDocument
      .querySelector(e.currentTarget.hash)
      .scrollIntoView();
  }
  function reset() {
    select("All");
    search("");
  }
  return (
    <>
      <header id="top">
        <a className="brand" href="#top" onClick={jump}>
          minimart<sup>✳︎</sup>
        </a>
        <nav>
          <a href="#shop" onClick={jump}>
            Shop all
          </a>
          <button
            onClick={() => {
              reset();
              if (!input.current) return;
              input.current.focus();
              input.current.scrollIntoView({ block: "center" });
            }}
          >
            Search
          </button>
          <button className="bag" onClick={() => open("Bag")}>
            Bag ({count})
          </button>
        </nav>
      </header>
      <main>
        <section className="hero">
          <div className="copy">
            <small>VOL. 01 &nbsp; / &nbsp; THE WEEKEND EDIT</small>
            <h1>
              Off <i>duty.</i>
            </h1>
            <p>
              Loose fits, loud headphones & a camera
              <br /> for the bits you'll want to remember.
            </p>
            <a className="cta" href="#shop" onClick={jump}>
              Shop the edit{" "}
              <svg width="20" height="20" aria-hidden="true">
                <path
                  d="M3 3L16 16M4 16H16V4"
                  stroke="currentColor"
                  strokeWidth="2"
                  fill="none"
                />
              </svg>
            </a>
          </div>
          <img
            src={campaign}
            alt="Friends at the skatepark in the Overtime jersey and Cherry tee"
          />
        </section>
        <section id="shop">
          {pending ? (
            <p role="status">Loading the collection…</p>
          ) : !available ? (
            <div className="oops">
              <strong>Oops! The rack is empty.</strong>
              <p>We couldn’t load your products. Gateway error 502.</p>
              <button className="cta" onClick={() => reload(retry + 1)}>
                Try again
              </button>
            </div>
          ) : (
            <>
              {slow && (
                <p className="delay">
                  Slow catalog · {delay} ms{" "}
                  <button onClick={() => reload(retry + 1)}>Retry</button>
                </p>
              )}
              <div className="title">
                <h2>
                  On the rack <sup>{visible.length}</sup>
                </h2>
                <input
                  type="search"
                  ref={input}
                  aria-label="Find products"
                  placeholder="Search the shop"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </div>
              <div className="filters">
                {["All", "Clothing", "Accessories", "Tech", "Shoes"].map(
                  (c) => (
                    <button
                      key={c}
                      aria-pressed={category === c}
                      onClick={() => select(c)}
                    >
                      {c}
                    </button>
                  ),
                )}
              </div>
              <div className="grid">
                {visible.map((p) => (
                  <button
                    className="product"
                    key={p.id}
                    onClick={() => {
                      pick(p);
                      fit("");
                      open("Details");
                    }}
                  >
                    <Photo id={p.id} />
                    <span className="plus">+</span>
                    <div className="caption">
                      <b>{p.name}</b>
                      <span>{money(p.price)}</span>
                    </div>
                    <div className="color">{p.color}</div>
                  </button>
                ))}
              </div>
              {!visible.length && (
                <p>
                  No matches here.{" "}
                  <button className="link" onClick={reset}>
                    Clear filters
                  </button>
                </p>
              )}
            </>
          )}
        </section>
      </main>
      <footer>
        minimart ✳︎ &nbsp; / &nbsp; Crashmosis demo store{" "}
        <a href="#top" onClick={jump}>
          Back to top ↑
        </a>
      </footer>
      <dialog
        ref={modal}
        aria-label={panel || "Shop"}
        onCancel={() => open("")}
        onClick={(e) => {
          if (e.target === modal.current) open("");
        }}
      >
        <article>
          <div className="title">
            <h2>
              {panel === "Details"
                ? item.name
                : panel === "Bag"
                  ? "Your bag (" + count + ")"
                  : panel}
            </h2>
            <button
              aria-label="Close"
              className="close"
              onClick={() => open("")}
            >
              ×
            </button>
          </div>
          {panel === "Details" && (
            <>
              <Photo id={item.id} />
              <p>
                {item.color} · {money(item.price)}
              </p>
              {sizes.length > 0 && (
                <>
                  <b>Choose size</b>
                  <div className="filters">
                    {sizes.map((s) => (
                      <button
                        key={s}
                        aria-pressed={size === s}
                        onClick={() => fit(s)}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </>
              )}
              <button
                className="cta"
                disabled={sizes.length > 0 && !size}
                onClick={() => {
                  change(item.id, size, 1);
                  open("Bag");
                }}
              >
                Add to bag +
              </button>
            </>
          )}
          {(panel === "Bag" || panel === "Checkout") && (
            <>
              {bag.map(({ id, qty, size }) => (
                <div className="line" key={id + size}>
                  <Photo id={id} />
                  <div>
                    <b>{products[id].name}</b> {size}
                    <br />
                    {panel === "Bag" ? (
                      <div className="step">
                        <button
                          aria-label="Decrease quantity"
                          onClick={() => change(id, size, -1)}
                        >
                          −
                        </button>
                        {qty}
                        <button
                          aria-label="Increase quantity"
                          onClick={() => change(id, size, 1)}
                        >
                          +
                        </button>
                      </div>
                    ) : (
                      "Qty " + qty
                    )}
                  </div>
                  <div>{money(products[id].price * qty)}</div>
                </div>
              ))}
              {count === 0 ? (
                <p>Your bag is empty.</p>
              ) : (
                <>
                  <h3>Total &nbsp; {money(total)}</h3>
                  {!available ? (
                    <p>Checkout unavailable during outage.</p>
                  ) : panel === "Bag" ? (
                    <button className="cta" onClick={() => open("Checkout")}>
                      Checkout →
                    </button>
                  ) : (
                    <>
                      <p>Practice checkout. No payment or delivery.</p>
                      <button
                        className="cta"
                        onClick={() => {
                          update([]);
                          open("Demo order placed");
                        }}
                      >
                        Place demo order
                      </button>
                      <button className="link" onClick={() => open("Bag")}>
                        Edit bag
                      </button>
                    </>
                  )}
                </>
              )}
            </>
          )}
          {panel === "Demo order placed" && (
            <p>Thanks for trying MiniMart! No money was charged.</p>
          )}
          {panel !== "Details" && (
            <button className="link" onClick={() => open("")}>
              Continue shopping
            </button>
          )}
        </article>
      </dialog>
    </>
  );
}
