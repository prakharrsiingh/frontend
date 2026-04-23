import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  addItem,
  clearSession,
  deleteItem,
  getAllItems,
  getStoredUser,
  logoutUser,
  searchItems,
  updateItem,
} from "../services/api";

const emptyItemForm = {
  itemName: "",
  description: "",
  type: "lost",
  location: "",
  date: "",
  contactInfo: "",
};

function formatDate(value) {
  if (!value) return "Not provided";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Invalid date";
  return date.toLocaleDateString();
}

function toDateInputValue(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().split("T")[0];
}

function DashboardPage() {
  const navigate = useNavigate();
  const [currentUser] = useState(getStoredUser());
  const [itemForm, setItemForm] = useState(emptyItemForm);
  const [editingItemId, setEditingItemId] = useState("");
  const [searchForm, setSearchForm] = useState({ itemName: "", type: "" });
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingItem, setSavingItem] = useState(false);
  const [searching, setSearching] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const exitToLogin = (message) => {
    clearSession();
    navigate("/login", { replace: true, state: { message } });
  };

  const loadItems = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getAllItems();
      setItems(data.items || []);
    } catch (err) {
      if (err.status === 401) {
        exitToLogin("Session expired. Please login again.");
        return;
      }
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resetItemForm = () => {
    setItemForm(emptyItemForm);
    setEditingItemId("");
  };

  const onItemChange = (event) => {
    const { name, value } = event.target;
    setItemForm((prev) => ({ ...prev, [name]: value }));
  };

  const onSearchChange = (event) => {
    const { name, value } = event.target;
    setSearchForm((prev) => ({ ...prev, [name]: value }));
  };

  const onItemSubmit = async (event) => {
    event.preventDefault();
    setSavingItem(true);
    setNotice("");
    setError("");

    const payload = {
      itemName: itemForm.itemName.trim(),
      description: itemForm.description.trim(),
      type: itemForm.type,
      location: itemForm.location.trim(),
      date: itemForm.date || undefined,
      contactInfo: itemForm.contactInfo.trim(),
    };

    try {
      if (editingItemId) {
        await updateItem(editingItemId, payload);
        setNotice("Item updated successfully.");
      } else {
        await addItem(payload);
        setNotice("Item added successfully.");
      }

      resetItemForm();
      await loadItems();
    } catch (err) {
      if (err.status === 401) {
        exitToLogin("Unauthorized access. Please login again.");
        return;
      }
      setError(err.message);
    } finally {
      setSavingItem(false);
    }
  };

  const onSearchSubmit = async (event) => {
    event.preventDefault();
    setSearching(true);
    setNotice("");
    setError("");

    try {
      const data = await searchItems({
        itemName: searchForm.itemName.trim(),
        type: searchForm.type,
      });
      setItems(data.items || []);
      setNotice(`Found ${data.count || 0} item(s).`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSearching(false);
    }
  };

  const clearSearch = async () => {
    setSearchForm({ itemName: "", type: "" });
    setNotice("");
    await loadItems();
  };

  const startEdit = (item) => {
    setEditingItemId(item._id);
    setItemForm({
      itemName: item.itemName || "",
      description: item.description || "",
      type: item.type || "lost",
      location: item.location || "",
      date: toDateInputValue(item.date),
      contactInfo: item.contactInfo || "",
    });
    setNotice("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const removeItem = async (itemId) => {
    setNotice("");
    setError("");

    try {
      await deleteItem(itemId);
      if (editingItemId === itemId) {
        resetItemForm();
      }
      setNotice("Item deleted successfully.");
      await loadItems();
    } catch (err) {
      if (err.status === 401) {
        exitToLogin("Unauthorized access. Please login again.");
        return;
      }
      setError(err.message);
    }
  };

  const onLogout = async () => {
    try {
      await logoutUser();
    } catch (err) {
      // Keep logout reliable even if API call fails.
    } finally {
      exitToLogin("Logged out successfully.");
    }
  };

  if (loading) {
    return <p className="status-text">Loading dashboard...</p>;
  }

  return (
    <div className="dashboard-shell">
      <section className="hero-panel">
        <div>
          <p className="eyebrow">Protected Dashboard</p>
          <h1>Lost & Found Item Management</h1>
          <p className="hero-copy">
            Report lost or found belongings, search campus records, and manage your own entries.
          </p>
        </div>

        <div className="hero-actions">
          <div className="user-chip">
            <strong>{currentUser?.name}</strong>
            <span>{currentUser?.email}</span>
          </div>
          <button type="button" className="btn danger" onClick={onLogout}>
            Logout
          </button>
        </div>
      </section>

      {notice && <p className="alert success">{notice}</p>}
      {error && <p className="alert error">{error}</p>}

      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>{editingItemId ? "Update Item" : "Add Item"}</h2>
              <p>
                Fill in the details for a lost or found item. Only logged-in users can submit or
                edit entries.
              </p>
            </div>
            {editingItemId && (
              <button type="button" className="btn ghost" onClick={resetItemForm}>
                Cancel Edit
              </button>
            )}
          </div>

          <form onSubmit={onItemSubmit} className="form-grid">
            <label>
              Item Name
              <input
                type="text"
                name="itemName"
                required
                value={itemForm.itemName}
                onChange={onItemChange}
              />
            </label>

            <label>
              Type
              <select name="type" value={itemForm.type} onChange={onItemChange}>
                <option value="lost">Lost</option>
                <option value="found">Found</option>
              </select>
            </label>

            <label className="wide-field">
              Description
              <textarea
                name="description"
                rows="4"
                required
                value={itemForm.description}
                onChange={onItemChange}
              />
            </label>

            <label>
              Location
              <input
                type="text"
                name="location"
                required
                value={itemForm.location}
                onChange={onItemChange}
              />
            </label>

            <label>
              Date
              <input type="date" name="date" value={itemForm.date} onChange={onItemChange} />
            </label>

            <label className="wide-field">
              Contact Info
              <input
                type="text"
                name="contactInfo"
                required
                value={itemForm.contactInfo}
                onChange={onItemChange}
              />
            </label>

            <button type="submit" className="btn primary" disabled={savingItem}>
              {savingItem ? "Saving..." : editingItemId ? "Update Item" : "Add Item"}
            </button>
          </form>
        </section>

        <section className="panel">
          <div className="panel-header">
            <div>
              <h2>Search Items</h2>
              <p>Search by item name or filter records by lost/found type.</p>
            </div>
          </div>

          <form onSubmit={onSearchSubmit} className="form-grid compact-form">
            <label>
              Item Name
              <input
                type="text"
                name="itemName"
                value={searchForm.itemName}
                onChange={onSearchChange}
              />
            </label>

            <label>
              Type
              <select name="type" value={searchForm.type} onChange={onSearchChange}>
                <option value="">All</option>
                <option value="lost">Lost</option>
                <option value="found">Found</option>
              </select>
            </label>

            <div className="button-row">
              <button type="submit" className="btn primary" disabled={searching}>
                {searching ? "Searching..." : "Search"}
              </button>
              <button type="button" className="btn ghost" onClick={clearSearch}>
                Clear
              </button>
            </div>
          </form>
        </section>
      </div>

      <section className="panel">
        <div className="panel-header">
          <div>
            <h2>All Reported Items</h2>
            <p>Browse the current list of lost and found entries from across campus.</p>
          </div>
          <span className="count-badge">{items.length} item(s)</span>
        </div>

        {items.length === 0 ? (
          <p className="empty-state">No items found. Add a new record or adjust your search.</p>
        ) : (
          <div className="item-list">
            {items.map((item) => {
              const isOwner = item.reportedBy?._id === currentUser?.id;

              return (
                <article key={item._id} className="item-card">
                  <div className="item-card-top">
                    <div>
                      <span className={`type-pill ${item.type}`}>{item.type}</span>
                      <h3>{item.itemName}</h3>
                    </div>
                    <div className="item-actions">
                      <button
                        type="button"
                        className="btn ghost"
                        onClick={() => startEdit(item)}
                        disabled={!isOwner}
                        title={isOwner ? "Edit your item" : "You can edit only your own items"}
                      >
                        Update
                      </button>
                      <button
                        type="button"
                        className="btn danger"
                        onClick={() => removeItem(item._id)}
                        disabled={!isOwner}
                        title={isOwner ? "Delete your item" : "You can delete only your own items"}
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  <p className="item-description">{item.description}</p>

                  <div className="item-meta">
                    <span>
                      <strong>Location:</strong> {item.location}
                    </span>
                    <span>
                      <strong>Date:</strong> {formatDate(item.date)}
                    </span>
                    <span>
                      <strong>Contact:</strong> {item.contactInfo}
                    </span>
                    <span>
                      <strong>Reported By:</strong> {item.reportedBy?.name || "Unknown"}
                    </span>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default DashboardPage;
