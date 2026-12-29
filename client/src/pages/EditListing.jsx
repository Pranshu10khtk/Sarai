import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import MainLayout from "../layouts/MainLayout.jsx";
import Loader from "../components/Loader.jsx";
import ErrorPage from "./ErrorPage.jsx";
import { useConfig } from "../context/ConfigContext.jsx";
import { useFlash } from "../context/FlashContext.jsx";
import { api } from "../services/api.js";

export default function EditListing() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { listingCategories } = useConfig();
  const { showSuccess, showError } = useFlash();

  const [loading, setLoading] = useState(true);
  const [errorState, setErrorState] = useState(null);
  const [currentImages, setCurrentImages] = useState([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("");
  const [country, setCountry] = useState("");
  const [location, setLocation] = useState("");
  const [category, setCategory] = useState("Other");
  const [taxRate, setTaxRate] = useState("0");
  const [taxApplicable, setTaxApplicable] = useState(false);
  const [files, setFiles] = useState([]);
  const [validated, setValidated] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.getListing(id)
      .then((data) => {
        if (!active) return;
        if (!data.isOwner) {
          showError("You do not have permission to edit this listing.");
          navigate(`/listings/${id}`, { replace: true });
          return;
        }
        const l = data.listing;
        setTitle(l.title || "");
        setDescription(l.description || "");
        setPrice(l.price != null ? String(l.price) : "");
        setCountry(l.country || "");
        setLocation(l.location || "");
        setCategory(l.category || "Other");
        setTaxRate(String(l.taxRate || 0));
        setTaxApplicable(Boolean(l.taxApplicable));
        setCurrentImages(l.images?.length ? l.images : [l.image].filter((img) => img?.url));
      })
      .catch((err) => {
        if (!active) return;
        setErrorState({ code: err.statusCode || 404, message: err.message });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [id, navigate, showError]);

  if (loading) {
    return (
      <MainLayout title="Sarai — Edit Listing">
        <Loader label="Loading listing editor..." />
      </MainLayout>
    );
  }

  if (errorState) {
    return <ErrorPage statusCode={errorState.code} message={errorState.message} />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setValidated(true);
    if (!title.trim() || !country.trim() || !location.trim() || price === "" || Number(price) < 0) return;

    setSubmitting(true);
    try {
      let payload;
      if (files.length > 0) {
        payload = new FormData();
        payload.append("listing[title]", title.trim());
        payload.append("listing[description]", description);
        payload.append("listing[price]", String(price));
        payload.append("listing[country]", country.trim());
        payload.append("listing[location]", location.trim());
        payload.append("listing[category]", category);
        payload.append("listing[taxApplicable]", String(taxApplicable));
        payload.append("listing[taxRate]", String(taxRate || 0));
        files.forEach((f) => payload.append("listingImages", f));
      } else {
        payload = {
          title: title.trim(),
          description,
          price: Number(price),
          country: country.trim(),
          location: location.trim(),
          category,
          taxApplicable,
          taxRate: Number(taxRate || 0)
        };
      }

      const data = await api.updateListing(id, payload);
      showSuccess(data.message || "Listing updated successfully.");
      navigate(`/listings/${id}`);
    } catch (err) {
      showError(err.message || "Could not update listing.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout title={`Sarai — Edit ${title}`}>
      <main className="edit-listing-page">
        <Link to={`/listings/${id}`} className="back-link">&larr; Back to listing</Link>
        <h1>Edit your Listing</h1>

        <form className={`edit-listing-form needs-validation ${validated ? "was-validated" : ""}`} onSubmit={handleSubmit} noValidate>
          <div className="edit-listing-field">
            <label htmlFor="title">Title</label>
            <input
              id="title"
              type="text"
              className="form-control"
              placeholder="Enter the title"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <div className="invalid-feedback">Please enter a title.</div>
          </div>

          <div className="edit-listing-field">
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              rows={5}
              className="form-control"
              placeholder="Enter the description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>

          <div className="edit-listing-field">
            <label>Current photos</label>
            <div className="edit-listing-image-gallery">
              {currentImages.map((img, idx) => (
                <img
                  key={`${img.url}-${idx}`}
                  className="edit-listing-image-preview"
                  src={img.url}
                  alt={`Photo ${idx + 1} for ${title}`}
                />
              ))}
            </div>
            <label htmlFor="listing-images">Add photos</label>
            <input
              id="listing-images"
              type="file"
              accept=".jpg,.jpeg,.png,image/jpeg,image/png"
              multiple
              className="form-control"
              onChange={(e) => setFiles(Array.from(e.target.files || []).slice(0, 10))}
            />
            <small>Select up to 10 JPG or PNG photos, up to 10 MB each. New photos are added to the current gallery.</small>
          </div>

          <div className="edit-listing-row">
            <div className="edit-listing-field">
              <label htmlFor="price">Price</label>
              <input
                id="price"
                type="number"
                min="0"
                className="form-control"
                placeholder="Enter the price"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
              />
              <div className="invalid-feedback">Please enter a valid price.</div>
            </div>

            <div className="edit-listing-field">
              <label htmlFor="country">Country</label>
              <input
                id="country"
                type="text"
                className="form-control"
                placeholder="Enter the country"
                required
                value={country}
                onChange={(e) => setCountry(e.target.value)}
              />
              <div className="invalid-feedback">Please enter a country.</div>
            </div>
          </div>

          <div className="edit-listing-row">
            <div className="edit-listing-field">
              <label htmlFor="listing-category">Stay type</label>
              <select
                id="listing-category"
                className="form-select"
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {listingCategories.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div className="edit-listing-field">
              <label htmlFor="listing-tax-rate">Tax rate (%)</label>
              <input
                id="listing-tax-rate"
                type="number"
                min="0"
                max="100"
                step="0.01"
                className="form-control"
                value={taxRate}
                onChange={(e) => setTaxRate(e.target.value)}
              />
              <small>Used when guests choose to include applicable tax.</small>
            </div>
          </div>

          <label className="listing-tax-field" htmlFor="listing-tax-applicable">
            <input
              id="listing-tax-applicable"
              type="checkbox"
              checked={taxApplicable}
              onChange={(e) => setTaxApplicable(e.target.checked)}
            />
            <span>
              <strong>Tax applies to this stay</strong>
              <small>Tax status is shown when guests browse listings.</small>
            </span>
          </label>

          <div className="edit-listing-field">
            <label htmlFor="location">Location</label>
            <input
              id="location"
              type="text"
              className="form-control"
              placeholder="Enter the location"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
            <div className="invalid-feedback">Please enter a location.</div>
          </div>

          <button type="submit" className="btn edit-btn" disabled={submitting}>
            {submitting ? "Saving..." : "Save Changes"}
          </button>
        </form>
      </main>
    </MainLayout>
  );
}
