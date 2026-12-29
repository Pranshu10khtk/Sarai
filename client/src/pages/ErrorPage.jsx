import { Link } from "react-router-dom";
import MainLayout from "../layouts/MainLayout.jsx";

export default function ErrorPage({ statusCode = 404, message = "The page you requested does not exist." }) {
  const heading = statusCode === 404
    ? "Page Not Found"
    : statusCode === 500
      ? "Server Error"
      : "Invalid Listing";

  return (
    <MainLayout title={`Sarai — Error ${statusCode}`}>
      <main className="error-page text-center py-5">
        <p className="text-muted mb-2">Error {statusCode}</p>
        <h1 className="display-4">{heading}</h1>
        <p className="lead">{message}</p>
        <Link to="/listings" className="btn btn-dark mt-3">View all listings</Link>
      </main>
    </MainLayout>
  );
}
