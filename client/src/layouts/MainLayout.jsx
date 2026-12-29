import { useEffect } from "react";
import Navbar from "../components/Navbar.jsx";
import Footer from "../components/Footer.jsx";
import FlashMessage from "../components/FlashMessage.jsx";

export default function MainLayout({ children, isLandingPage = false, title = "Sarai" }) {
  useEffect(() => {
    document.title = title;
  }, [title]);

  useEffect(() => {
    if (isLandingPage) {
      document.body.classList.add("sarai-landing-body");
    } else {
      document.body.classList.remove("sarai-landing-body");
    }
    return () => {
      document.body.classList.remove("sarai-landing-body");
    };
  }, [isLandingPage]);

  if (isLandingPage) {
    return (
      <div className="sarai-landing-viewport">
        <div className="sarai-landing-shell">
          <Navbar isLandingPage />
          <div className="sarai-landing-flash-wrap">
            <FlashMessage />
          </div>
          {children}
          <Footer isLandingPage />
        </div>
      </div>
    );
  }

  return (
    <>
      <Navbar />
      <div className="container">
        <FlashMessage />
        {children}
      </div>
      <Footer />
    </>
  );
}
