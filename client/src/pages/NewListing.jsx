import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import MainLayout from "../layouts/MainLayout.jsx";
import { useConfig } from "../context/ConfigContext.jsx";
import { useFlash } from "../context/FlashContext.jsx";
import { api } from "../services/api.js";

export default function NewListing() {
  const navigate = useNavigate();
  const { listingCategories, defaultImageUrl } = useConfig();
  const { showSuccess, showError } = useFlash();
  const fileInputRef = useRef(null);

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(listingCategories[0] || "Other");
  const [description, setDescription] = useState("");
  const [location, setLocation] = useState("");
  const [country, setCountry] = useState("");
  const [price, setPrice] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [taxApplicable, setTaxApplicable] = useState(false);
  const [taxRate, setTaxRate] = useState("0");
  const [files, setFiles] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [dragOver, setDragOver] = useState(false);
  const [validated, setValidated] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const urls = files.map((file) => URL.createObjectURL(file));
    setPreviews(urls);
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  }, [files]);

  const handleFilesSelected = (fileList) => {
    const selected = Array.from(fileList || [])
      .filter((f) => ["image/jpeg", "image/png"].includes(f.type))
      .slice(0, 10);
    setFiles(selected);
  };

  const previewImgSrc = previews[0]
    || (imageUrl.trim().startsWith("http") ? imageUrl.trim() : defaultImageUrl);

  const combinedLocation = [location.trim(), country.trim()].filter(Boolean).join(", ") || "City, Country";
  const parsedPrice = parseFloat(price);
  const displayPrice = !Number.isNaN(parsedPrice) && parsedPrice >= 0 ? parsedPrice.toLocaleString("en-IN") : "0";

  const handleSubmit = async (event) => {
    event.preventDefault();
    setValidated(true);
    setErrorMsg("");

    if (!title.trim() || !description.trim() || !location.trim() || !country.trim() || price === "" || Number(price) < 0) {
      return;
    }

    setSubmitting(true);
    try {
      let payload;
      if (files.length > 0) {
        payload = new FormData();
        payload.append("listing[title]", title.trim());
        payload.append("listing[category]", category);
        payload.append("listing[description]", description.trim());
        payload.append("listing[location]", location.trim());
        payload.append("listing[country]", country.trim());
        payload.append("listing[price]", String(price));
        payload.append("listing[taxApplicable]", String(taxApplicable));
        payload.append("listing[taxRate]", String(taxApplicable ? (taxRate || 0) : 0));
        if (imageUrl.trim()) {
          payload.append("listing[image][url]", imageUrl.trim());
        }
        files.forEach((file) => payload.append("listingImages", file));
      } else {
        payload = {
          title: title.trim(),
          category,
          description: description.trim(),
          location: location.trim(),
          country: country.trim(),
          price: Number(price),
          taxApplicable,
          taxRate: taxApplicable ? Number(taxRate || 0) : 0,
          ...(imageUrl.trim() ? { image: { url: imageUrl.trim() } } : {})
        };
      }

      const data = await api.createListing(payload);
      showSuccess(data.message || "Your listing has been published.");
      navigate(`/listings/${data.listing._id}`);
    } catch (err) {
      setErrorMsg(err.message || "Could not create listing.");
      showError(err.message || "Could not create listing.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <MainLayout title="Sarai — Create a New Listing">
      <main className="new-listing-page">
        <div className="new-listing-shell">
          <header className="new-listing-header">
            <Link to="/listings" className="back-link">
              <i className="fa-solid fa-arrow-left" />
              <span>Back to listings</span>
            </Link>
            <div className="header-titles">
              <span className="host-badge">
                <i className="fa-solid fa-house-chimney-user" /> Become a Host
              </span>
              <h1>Create a New Listing</h1>
              <p className="new-listing-intro">
                Tell travelers about your place. Set your price, upload your best photos, and start welcoming guests.
              </p>
            </div>
          </header>

          {errorMsg && (
            <div className="alert alert-danger new-listing-alert" role="alert">
              <i className="fa-solid fa-circle-exclamation" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="new-listing-layout">
            <div className="form-column">
              <form
                className={`new-listing-form needs-validation ${validated ? "was-validated" : ""}`}
                onSubmit={handleSubmit}
                noValidate
              >
                <section className="form-card" aria-labelledby="step-basic-title">
                  <div className="form-card-header">
                    <span className="step-indicator">1</span>
                    <div>
                      <h2 id="step-basic-title">Basic Information</h2>
                      <p>Give your listing a memorable name and describe its personality.</p>
                    </div>
                  </div>
                  <div className="form-card-body">
                    <div className="form-group">
                      <label htmlFor="title" className="form-label">Listing title <span className="required-star">*</span></label>
                      <div className="input-with-icon">
                        <i className="fa-solid fa-heading input-icon" aria-hidden="true" />
                        <input
                          id="title"
                          type="text"
                          className="form-control"
                          placeholder="e.g., Lakefront Heritage Villa with Private Garden"
                          maxLength={100}
                          required
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                        />
                      </div>
                      <div className="field-hint">Keep it descriptive and highlight unique features.</div>
                      <div className="invalid-feedback">Please enter a descriptive title for your place.</div>
                    </div>

                    <div className="form-group">
                      <label htmlFor="listing-category" className="form-label">Stay type <span className="required-star">*</span></label>
                      <div className="input-with-icon">
                        <i className="fa-solid fa-shapes input-icon" aria-hidden="true" />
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
                      <div className="field-hint">Helps travelers find the exact space they are searching for.</div>
                    </div>

                    <div className="form-group">
                      <label htmlFor="description" className="form-label">Description <span className="required-star">*</span></label>
                      <textarea
                        id="description"
                        className="form-control form-textarea"
                        rows={5}
                        placeholder="Tell guests about your space, its unique charm, the surroundings, and what makes staying here special..."
                        required
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                      />
                      <div className="field-hint">Describe amenities, the view, check-in atmosphere, or peacefulness.</div>
                      <div className="invalid-feedback">Please write a brief description of your stay.</div>
                    </div>
                  </div>
                </section>

                <section className="form-card" aria-labelledby="step-location-title">
                  <div className="form-card-header">
                    <span className="step-indicator">2</span>
                    <div>
                      <h2 id="step-location-title">Location</h2>
                      <p>Where will guests be staying?</p>
                    </div>
                  </div>
                  <div className="form-card-body">
                    <div className="form-row-2">
                      <div className="form-group">
                        <label htmlFor="location" className="form-label">City / Area <span className="required-star">*</span></label>
                        <div className="input-with-icon">
                          <i className="fa-solid fa-location-dot input-icon" aria-hidden="true" />
                          <input
                            id="location"
                            type="text"
                            className="form-control"
                            placeholder="e.g., Shamla Hills, Bhopal"
                            required
                            value={location}
                            onChange={(e) => setLocation(e.target.value)}
                          />
                        </div>
                        <div className="invalid-feedback">Please enter the location or city.</div>
                      </div>

                      <div className="form-group">
                        <label htmlFor="country" className="form-label">Country <span className="required-star">*</span></label>
                        <div className="input-with-icon">
                          <i className="fa-solid fa-globe input-icon" aria-hidden="true" />
                          <input
                            id="country"
                            type="text"
                            className="form-control"
                            placeholder="e.g., India"
                            required
                            value={country}
                            onChange={(e) => setCountry(e.target.value)}
                          />
                        </div>
                        <div className="invalid-feedback">Please enter the country.</div>
                      </div>
                    </div>
                  </div>
                </section>

                <section className="form-card" aria-labelledby="step-photos-title">
                  <div className="form-card-header">
                    <span className="step-indicator">3</span>
                    <div>
                      <h2 id="step-photos-title">Photos &amp; Gallery</h2>
                      <p>Great photos make your stay stand out and inspire bookings.</p>
                    </div>
                  </div>
                  <div className="form-card-body">
                    <div
                      className={`upload-dropzone ${dragOver ? "dragover" : ""}`}
                      tabIndex={0}
                      role="button"
                      aria-label="Upload photos"
                      onClick={() => fileInputRef.current?.click()}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          fileInputRef.current?.click();
                        }
                      }}
                      onDragEnter={(e) => { e.preventDefault(); setDragOver(true); }}
                      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                      onDragLeave={(e) => { e.preventDefault(); setDragOver(false); }}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragOver(false);
                        handleFilesSelected(e.dataTransfer?.files);
                      }}
                    >
                      <div className="dropzone-bubble"><i className="fa-solid fa-cloud-arrow-up" /></div>
                      <h3>Upload photos from your device</h3>
                      <p>Drag &amp; drop image files here, or <span className="dropzone-link">browse files</span></p>
                      <span className="dropzone-spec">Supports JPG, PNG up to 10 MB each (up to 10 photos)</span>
                      <input
                        ref={fileInputRef}
                        id="listing-images"
                        type="file"
                        accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                        className="visually-hidden"
                        multiple
                        onChange={(e) => handleFilesSelected(e.target.files)}
                      />
                    </div>

                    {previews.length > 0 && (
                      <div className="photo-preview-grid">
                        {previews.map((src, idx) => (
                          <div key={src} className="preview-thumbnail-wrap">
                            <img src={src} alt={`Selected photo ${idx + 1}`} />
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="or-separator"><span>OR</span></div>

                    <div className="form-group">
                      <label htmlFor="image-url" className="form-label">Or paste an online photo URL</label>
                      <div className="input-with-icon">
                        <i className="fa-solid fa-link input-icon" aria-hidden="true" />
                        <input
                          id="image-url"
                          type="url"
                          className="form-control"
                          placeholder="https://images.unsplash.com/photo-..."
                          value={imageUrl}
                          onChange={(e) => setImageUrl(e.target.value)}
                        />
                      </div>
                      <div className="field-hint">Already have a photo hosted online? Paste the image address directly.</div>
                    </div>
                  </div>
                </section>

                <section className="form-card" aria-labelledby="step-pricing-title">
                  <div className="form-card-header">
                    <span className="step-indicator">4</span>
                    <div>
                      <h2 id="step-pricing-title">Pricing &amp; Tax Details</h2>
                      <p>Set your nightly base rate and manage applicable taxes.</p>
                    </div>
                  </div>
                  <div className="form-card-body">
                    <div className="form-group">
                      <label htmlFor="price" className="form-label">Nightly price (&#8377;) <span className="required-star">*</span></label>
                      <div className="input-with-prefix">
                        <span className="currency-prefix">&#8377;</span>
                        <input
                          id="price"
                          type="number"
                          min="0"
                          step="1"
                          placeholder="3500"
                          className="form-control price-input"
                          required
                          value={price}
                          onChange={(e) => setPrice(e.target.value)}
                        />
                        <span className="input-suffix">/ night</span>
                      </div>
                      <div className="field-hint">Competitive rates help you attract early reviews and bookings.</div>
                      <div className="invalid-feedback">Please enter a valid nightly price.</div>
                    </div>

                    <div className="tax-card-wrapper">
                      <label className="tax-toggle-row" htmlFor="listing-tax-applicable">
                        <input
                          id="listing-tax-applicable"
                          type="checkbox"
                          role="switch"
                          checked={taxApplicable}
                          onChange={(e) => setTaxApplicable(e.target.checked)}
                        />
                        <span className="toggle-slider" aria-hidden="true" />
                        <div className="toggle-label-group">
                          <strong>Tax applies to this stay</strong>
                          <small>Guests can toggle to see prices inclusive of applicable taxes.</small>
                        </div>
                      </label>

                      {taxApplicable && (
                        <div className="tax-rate-container">
                          <label htmlFor="listing-tax-rate" className="form-label">Tax rate (%)</label>
                          <div className="input-with-suffix">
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
                            <span className="percent-suffix">%</span>
                          </div>
                          <small className="field-hint">Calculated and added when guests choose to view taxes.</small>
                        </div>
                      )}
                    </div>
                  </div>
                </section>

                <div className="form-submit-bar">
                  <Link to="/listings" className="btn btn-outline-secondary cancel-btn">Cancel</Link>
                  <button type="submit" className="btn btn-primary submit-btn" disabled={submitting}>
                    <span>{submitting ? "Publishing..." : "Publish listing"}</span>
                    <i className="fa-solid fa-arrow-right" aria-hidden="true" />
                  </button>
                </div>
              </form>
            </div>

            <aside className="preview-column">
              <div className="preview-sticky-wrap">
                <div className="preview-card-box">
                  <div className="preview-header">
                    <i className="fa-solid fa-eye" />
                    <span>Live Guest Preview</span>
                  </div>
                  <div className="preview-card-container">
                    <article className="stay-card preview-stay-card">
                      <div className="stay-image-wrapper">
                        <img src={previewImgSrc} alt="Listing preview" loading="lazy" />
                        <span className="preview-category-badge">{category}</span>
                        <span className="preview-fav-badge" aria-hidden="true">
                          <i className="fa-regular fa-heart" />
                        </span>
                      </div>
                      <div className="stay-content">
                        <h3>{title.trim() || "Your listing title will appear here"}</h3>
                        <div className="stay-meta">
                          <span><i className="fa-solid fa-location-dot" /> {combinedLocation}</span>
                          <span className="rating"><i className="fa-solid fa-star" /> New</span>
                        </div>
                        <div className="stay-price">
                          <strong>&#8377; {displayPrice}</strong> <span>night</span>
                        </div>
                      </div>
                    </article>
                  </div>
                </div>

                <div className="host-tips-card">
                  <div className="tip-header">
                    <i className="fa-solid fa-lightbulb" />
                    <span>Hosting Tips for Success</span>
                  </div>
                  <ul className="tip-list">
                    <li><strong>High quality photos:</strong> Listings with bright, clear photos receive up to 2x more inquiries.</li>
                    <li><strong>Accurate descriptions:</strong> Mentioning bed comfort, WiFi speed, and noise levels builds guest trust.</li>
                    <li><strong>Fair pricing:</strong> Setting competitive initial rates helps you secure your first 5-star reviews faster.</li>
                  </ul>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </main>
    </MainLayout>
  );
}
