import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import SiteHeader from "../components/SiteHeader";
import ProductCard from "../components/ProductCard";
import { api } from "../lib/api";
import type { Product } from "../types";

export default function Storefront() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api<{ products: Product[]; categories: string[] }>("/products")
      .then((result) => { setProducts(result.products); setCategories(result.categories); })
      .catch((reason: Error) => setError(reason.message))
      .finally(() => setLoading(false));
  }, []);

  const visible = useMemo(() => products.filter((product) => {
    const matchesCategory = category === "All" || product.category === category;
    const text = `${product.name} ${product.description} ${product.category}`.toLowerCase();
    return matchesCategory && text.includes(search.toLowerCase());
  }), [products, category, search]);

  return <>
    <SiteHeader />
    <main>
      <section className="hero-section">
        <div className="hero-copy"><span className="eyebrow"><i/> YOUR NEIGHBOURHOOD, IN EVERY BASKET</span><h1>Good food.<br/><em>Good days.</em></h1><p>Everyday essentials, thoughtfully selected and delivered with care. A simpler way to shop for the things that make home feel like home.</p><a href="#shop" className="button button-light">Explore the collection <span>↘</span></a><div className="hero-trust"><span>✳ Fresh picks daily</span><span>✳ Simple, honest prices</span></div></div>
        <div className="hero-art"><div className="hero-orbit orbit-one"/><div className="hero-orbit orbit-two"/><div className="hero-basket"><span>🥬</span><span>🍎</span><span>🥖</span><span>🥛</span><span>🍊</span></div><div className="hero-note note-top">A little fresher<br/><b>every day.</b></div><div className="hero-note note-bottom"><strong>01 / 04</strong><span>Thoughtful essentials</span></div></div>
      </section>
      <section className="promise-strip"><div><b>01</b><span><strong>Picked with care</strong><small>Only what we'd bring home.</small></span></div><div><b>02</b><span><strong>Prices that make sense</strong><small>Quality without the fuss.</small></span></div><div><b>03</b><span><strong>At your doorstep</strong><small>From our store to your door.</small></span></div></section>
      <section id="shop" className="catalog-section page-container">
        <div className="section-heading"><div><span className="eyebrow">THE EVERYDAY EDIT</span><h2>Find your <em>good things.</em></h2></div><p>A considered collection of everyday favourites. Search, choose, and leave the rest to us.</p></div>
        <div className="catalog-controls"><div className="category-tabs"><button className={category === "All" ? "selected" : ""} onClick={() => setCategory("All")}>All picks</button>{categories.map((item) => <button key={item} className={category === item ? "selected" : ""} onClick={() => setCategory(item)}>{item}</button>)}</div><label className="search-box"><span>⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search your essentials"/></label></div>
        {error && <div className="notice notice-error">{error}</div>}
        {loading ? <div className="loading-grid">{[1,2,3,4].map((n) => <div className="skeleton" key={n}/>)}</div> : visible.length ? <div className="product-grid">{visible.map((product) => <ProductCard key={product.id} product={product}/>)}</div> : <div className="empty-state"><span>🧺</span><h3>Nothing on this shelf yet.</h3><p>Try another search or category.</p></div>}
      </section>
      <section className="closing-banner"><div><span className="eyebrow">A BETTER KIND OF EVERYDAY</span><h2>Make room for<br/><em>the good stuff.</em></h2><p>Start your basket today. Your next good meal is closer than you think.</p><Link to="/cart" className="button button-dark">View your basket ↗</Link></div><div className="closing-art">🥑<span>✳</span>🍋<b>Fresh<br/>starts here.</b></div></section>
    </main>
    <footer className="site-footer"><div className="footer-brand">grocer<span>flow</span></div><p>Thoughtful retail, made simpler.</p><small>© {new Date().getFullYear()} GrocerFlow. Demo commerce platform.</small></footer>
  </>;
}
