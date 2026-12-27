import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import "./shop.css";
import campaign from "./campaign.webp";

function App() {
  const [products, setProducts] = useState(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch("http://127.0.0.1:8000/products")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Backend error");
        }
        return response.json();
      })
      .then((data) => {
        setProducts(data);
      })
      .catch((error) => {
        console.error(error);
        setError(true);
      });
  }, []);

  if (error) {
    return (
      <div style={{ textAlign: "center", marginTop: "150px" }}>
        <h1>Oops!</h1>
        <h2>Unable to load products</h2>
        <p>Our store is temporarily unavailable.</p>
        <button
          className="cta"
          onClick={() => window.location.reload()}
        >
          Try Again
        </button>
      </div>
    );
  }

  if (products === null) {
    return <h2>Loading products...</h2>;
  }

  return <Storefront products={products} />;
}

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
function Storefront({ products }) {
  const [query, search] = useState("");
  const [category, select] = useState("All");
  const [panel, open] = useState("");
  const [item, pick] = useState(products[0]);
  const [size, fit] = useState("");
  const [bag, update] = useState(() =>
    JSON.parse(localStorage.getItem("mini-bag-v1") || "[]"),
  );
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
    localStorage.setItem("mini-bag-v1", JSON.stringify(bag));
  }, [bag]);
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
  function reset() {
    select("All");
    search("");
  }
  return (
    <>
      <header id="top">
        <a className="brand" href="#top" onClick={reset}>
          minimart<sup>✳︎</sup>
        </a>
        <nav>
          <a href="#shop" onClick={reset}>
            Shop all
          </a>
          <button
            onClick={() => {
              reset();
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
            <a className="cta" href="#shop" onClick={reset}>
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
            {["All", "Clothing", "Accessories", "Tech", "Shoes"].map((c) => (
              <button
                key={c}
                aria-pressed={category === c}
                onClick={() => select(c)}
              >
                {c}
              </button>
            ))}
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
        </section>
      </main>
      <footer>
        minimart ✳︎ &nbsp; / &nbsp; Crashmosis demo store{" "}
        <a href="#top">Back to top ↑</a>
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
                  {panel === "Bag" ? (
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
createRoot(document.getElementById("root")).render(<App />);
