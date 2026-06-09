import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useProducts } from '../context/ProductsContext';
import { api } from '../services/api';
import ProductCard from '../components/ProductCard';
import SkeletonLoader from '../components/SkeletonLoader';

export default function CollectionPage() {
  const { collectionId } = useParams();
  const { products, loading: productsLoading } = useProducts();
  const navigate = useNavigate();
  
  const [collection, setCollection] = useState(null);
  const [loadingCollection, setLoadingCollection] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function fetchCollection() {
      setLoadingCollection(true);
      setError(null);
      try {
        const data = await api.getCollection(collectionId);
        if (data && data.success && data.collection) {
          setCollection(data.collection);
        } else {
          setError('Collection not found.');
        }
      } catch (err) {
        console.error('Failed to load collection details:', err);
        setError(err.message || 'Failed to load collection.');
      } finally {
        setLoadingCollection(false);
      }
    }
    fetchCollection();
  }, [collectionId]);

  // Filter products by collection slug
  const collectionProducts = products.filter(
    (p) => p.collection_id && p.collection_id.toLowerCase() === collectionId.toLowerCase()
  );

  const firstProductImage = collectionProducts.length > 0 ? collectionProducts[0].image : '';

  if (loadingCollection || productsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-obsidian py-24">
        <SkeletonLoader />
      </div>
    );
  }

  if (error || !collection) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-obsidian text-center px-4 py-24">
        <h1 className="font-cinzel text-3xl text-gold mb-4">Collection Not Found</h1>
        <p className="text-text-secondary mb-8">The collection you are trying to view does not exist or has been archived.</p>
        <Link to="/shop" className="px-6 py-3 border border-gold text-gold hover:bg-gold hover:text-obsidian transition-all duration-300 font-cinzel tracking-wider">
          Return to Treasury
        </Link>
      </div>
    );
  }

  // Create a pretty display title by removing hyphens and capitalizing
  const displayTitle = collection.name || collection.slug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

  return (
    <main className="min-h-screen bg-obsidian text-parchment pb-24" style={{ direction: 'ltr' }}>
      {/* Back button */}
      <div className="max-w-7xl mx-auto px-6 pt-6 mb-4">
        <button 
          onClick={() => navigate(-1)} 
          className="btn-seal btn-seal-ghost" 
          style={{ padding: '8px 20px', fontSize: '9px', letterSpacing: '0.2em' }}
        >
          ← Back
        </button>
      </div>
      {/* Collection Hero Banner */}
      <div className="relative w-full h-[50vh] md:h-[60vh] flex items-center justify-center overflow-hidden border-b border-border">
        {/* Banner Background Image */}
        <div className="absolute inset-0 z-0">
          <img 
            src={collection.banner || `/api/image.php?path=collections/${collection.slug}/banner.png`}
            alt={displayTitle}
            className="w-full h-full object-cover scale-105 filter brightness-[0.55] contrast-[1.1] blur-[1px]"
            onError={(e) => {
              if (firstProductImage && !e.target.dataset.triedFallback) {
                e.target.dataset.triedFallback = 'true';
                e.target.src = firstProductImage;
              } else {
                e.target.onerror = null;
                e.target.style.display = 'none';
              }
            }}
          />
          {/* Obsidian Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-transparent to-obsidian opacity-70" />
          <div className="absolute inset-0 bg-radial-gradient from-transparent to-obsidian opacity-40" />
        </div>

        {/* Content Container */}
        <div className="relative z-10 max-w-4xl mx-auto text-center px-6 mt-12">
          <span className="font-cinzel text-xs text-gold tracking-[0.3em] uppercase block mb-4 animate-fade-in">
            Heritage Collection
          </span>
          <h1 className="font-cinzel text-4xl md:text-6xl font-medium tracking-[0.12em] text-parchment mb-4 drop-shadow-[0_4px_12px_rgba(0,0,0,0.8)]">
            {displayTitle}
          </h1>
          
          <div className="ornament mb-6">
            <div className="ornament-diamond" />
          </div>

          <p className="font-display text-lg md:text-xl text-text-secondary italic max-w-2xl mx-auto leading-relaxed drop-shadow-[0_2px_4px_rgba(0,0,0,0.6)]">
            {collection.description || 'Distilled using ancient ancestral methods passed down through generations of Al-Faras master perfumers.'}
          </p>
        </div>
      </div>

      {/* Products Grid Section */}
      <div className="max-w-7xl mx-auto px-6 mt-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between border-b border-border pb-6 mb-12">
          <div>
            <h2 className="font-cinzel text-xl text-gold tracking-widest uppercase mb-2">
              Available Formulations
            </h2>
            <p className="text-sm text-text-muted">
              Discover {collectionProducts.length} sovereign artifact{collectionProducts.length !== 1 ? 's' : ''} in this collection.
            </p>
          </div>
          
          <Link to="/shop" className="text-xs text-gold font-cinzel hover:text-gold-bright tracking-widest uppercase transition-all duration-300 mt-4 md:mt-0 flex items-center gap-2">
            ← Browse All Collections
          </Link>
        </div>

        {collectionProducts.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-border rounded-lg bg-obsidian-2">
            <p className="text-text-muted italic mb-6">No products are currently cataloged under this collection.</p>
            <Link to="/shop" className="px-6 py-2 border border-gold text-xs text-gold hover:bg-gold hover:text-obsidian transition-all duration-300 font-cinzel tracking-wider">
              Explore Main Treasury
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
            {collectionProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
