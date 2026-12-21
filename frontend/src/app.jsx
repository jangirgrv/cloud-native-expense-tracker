import { useEffect, useState } from "react";
import config from "../ui-config.json";

export default function App() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState("");
  const [formData, setFormData] = useState({});

  const loadItems = async (query = "") => {
    const url = query
      ? `${config.apiBaseUrl}/items?search=${encodeURIComponent(query)}`
      : `${config.apiBaseUrl}/items`;
    const res = await fetch(url);
    const data = await res.json();
    setItems(data.items || []);
    setTotal(data.total_amount || 0);
  };

  useEffect(() => {
    loadItems(search);
  }, [search]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = { ...formData, amount: parseFloat(formData.amount) };
    await fetch(`${config.apiBaseUrl}/items`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    setFormData({});
    loadItems(search);
  };

  const handleDelete = async (id) => {
    await fetch(`${config.apiBaseUrl}/items/${id}`, { method: "DELETE" });
    loadItems(search);
  };

  return (
    <div style={{ padding: "2rem", fontFamily: "sans-serif", background: "#0f172a", color: "#f8fafc", minHeight: "100vh" }}>
      <div style={{ maxWidth: "900px", margin: "0 auto" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "1.5rem" }}>
          <div>
            <h1 style={{ margin: 0 }}>{config.appTitle}</h1>
            <p style={{ color: "#94a3b8", margin: "0.25rem 0 0" }}>{config.subtitle}</p>
          </div>
          <div style={{ background: "#064e3b", color: "#34d399", padding: "0.5rem 1rem", borderRadius: "8px", fontWeight: "bold" }}>
            Total: {config.currency}{total.toFixed(2)}
          </div>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "0.75rem", marginBottom: "1rem" }}>
          {config.fields.map((field) => (
            <input
              key={field.name}
              type={field.type}
              step={field.step}
              required={field.required}
              placeholder={field.label}
              value={formData[field.name] || ""}
              onChange={(e) => setFormData({ ...formData, [field.name]: e.target.value })}
              style={{ padding: "0.6rem", borderRadius: "6px", border: "1px solid #334155", background: "#1e293b", color: "#fff" }}
            />
          ))}
          <button type="submit" style={{ background: "#2563eb", color: "#fff", border: "none", borderRadius: "6px", cursor: "pointer", fontWeight: "bold" }}>
            + Add Item
          </button>
        </form>

        <input
          type="text"
          placeholder="Search by name or category..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: "100%", padding: "0.6rem", marginBottom: "1rem", borderRadius: "6px", border: "1px solid #334155", background: "#1e293b", color: "#fff", boxSizing: "border-box" }}
        />

        <table style={{ width: "100%", borderCollapse: "collapse", background: "#1e293b", borderRadius: "8px", overflow: "hidden" }}>
          <thead>
            <tr style={{ background: "#334155", textAlign: "left" }}>
              {config.columns.map((col) => (
                <th key={col.key} style={{ padding: "0.75rem" }}>{col.label}</th>
              ))}
              <th style={{ padding: "0.75rem", textAlign: "right" }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} style={{ borderTop: "1px solid #334155" }}>
                {config.columns.map((col) => (
                  <td key={col.key} style={{ padding: "0.75rem" }}>
                    {col.isCurrency ? `${config.currency}${Number(item[col.key]).toFixed(2)}` : item[col.key]}
                  </td>
                ))}
                <td style={{ padding: "0.75rem", textAlign: "right" }}>
                  <button onClick={() => handleDelete(item.id)} style={{ background: "none", border: "none", color: "#fb7185", cursor: "pointer" }}>
                    Delete
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

