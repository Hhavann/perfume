import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export default function TawkChat() {
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith('/admin');

  useEffect(() => {
    const propertyId = import.meta.env.VITE_TAWK_PROPERTY_ID;
    const widgetId = import.meta.env.VITE_TAWK_WIDGET_ID;

    console.log("[ALFARAS TawkChat] VITE_TAWK_PROPERTY_ID:", propertyId);
    console.log("[ALFARAS TawkChat] VITE_TAWK_WIDGET_ID:", widgetId);

    if (!propertyId || !widgetId) {
      console.warn("Tawk.to integration: VITE_TAWK_PROPERTY_ID or VITE_TAWK_WIDGET_ID is missing in env.");
      return;
    }

    window.Tawk_API = window.Tawk_API || {};
    window.Tawk_LoadStart = new Date();

    // Check if script already exists
    let script = document.getElementById('tawk-script');
    console.log("[ALFARAS TawkChat] Existing script tag:", !!script);
    if (!script) {
      script = document.createElement('script');
      script.id = 'tawk-script';
      script.src = `https://embed.tawk.to/${propertyId}/${widgetId}`;
      script.async = true;
      script.charset = 'UTF-8';
      script.setAttribute('crossorigin', '*');
      document.head.appendChild(script);
      console.log("[ALFARAS TawkChat] Appended script tag to head");
    }
  }, []);

  useEffect(() => {
    let intervalId;

    const applyVisibility = () => {
      if (window.Tawk_API && typeof window.Tawk_API.show === 'function' && typeof window.Tawk_API.hide === 'function') {
        if (isAdmin) {
          window.Tawk_API.hide();
        } else {
          window.Tawk_API.show();
        }
        return true;
      }
      return false;
    };

    // Try applying immediately
    const success = applyVisibility();

    if (!success) {
      // Poll every 200ms for up to 30 attempts (6 seconds) to wait for widget initialization
      let attempts = 0;
      intervalId = setInterval(() => {
        attempts++;
        const done = applyVisibility();
        if (done || attempts >= 30) {
          clearInterval(intervalId);
        }
      }, 200);
    }

    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [isAdmin, pathname]);

  return null;
}
