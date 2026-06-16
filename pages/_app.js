// pages/_app.js
// This wraps every page in the app and imports global styles.
import '../styles/globals.css';

export default function App({ Component, pageProps }) {
  return <Component {...pageProps} />;
}
