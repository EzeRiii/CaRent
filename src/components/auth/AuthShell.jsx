
import Footer from '../layout/Footer';
import { useImageLoaded } from '../../hooks/useImageLoaded';
import '../../styles/auth.css';

export default function AuthShell({ variant, image, heroTop, heroBottom, children }) {
  const { loaded, imageProps } = useImageLoaded(image);
  return (
    <>
      <main className="auth-page">
        <section className={`auth-card auth-card--${variant}`}>
          <aside className={`auth-hero ${loaded ? '' : 'photo-loading'}`}>
            <img
              {...imageProps}
              src={image}
              alt=""
              fetchPriority="high"
              className={`photo-fade ${loaded ? 'is-loaded' : ''}`}
            />
            {heroBottom && <div className="auth-hero__shade" />}
            {heroTop && <div className="auth-hero__top">{heroTop}</div>}
            {heroBottom && <div className="auth-hero__bottom">{heroBottom}</div>}
          </aside>
          <div className="auth-panel">{children}</div>
        </section>
      </main>
      <Footer />
    </>
  );
}