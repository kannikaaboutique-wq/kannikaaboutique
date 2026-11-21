import { useEffect, useState } from 'react';
import Layout from '../components/Layout/Layout';
import Loader from '../components/Loader/Loader';
import ImageUpload from '../components/ImageUpload/ImageUpload';
import { getCarouselImages, deleteCarouselImage } from '../api/carouselApi';
import { imageUrl } from '../utils/imageUrl';
import { notifyError, notifySuccess } from '../utils/toast';

export default function CarouselManager() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(null);

  useEffect(() => {
    getCarouselImages()
      .then(setItems)
      .catch((e) => notifyError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this image permanently?')) return;
    setDeleting(id);
    try {
      await deleteCarouselImage(id);
      setItems((prev) => prev.filter((i) => i._id !== id));
      notifySuccess('Image deleted');
    } catch (err) {
      notifyError(err.message);
    } finally {
      setDeleting(null);
    }
  };

  return (
    <Layout title="Carousel Management">
      <h2 className="panel-title">Add New Image</h2>
      <ImageUpload onUploaded={(item) => setItems((prev) => [item, ...prev])} />

      <h2 className="panel-title section-gap">All Images ({items.length})</h2>
      {loading ? (
        <Loader />
      ) : items.length === 0 ? (
        <div className="empty">No carousel images yet. Upload your first one above.</div>
      ) : (
        <div className="img-grid">
          {items.map((item) => (
            <div className="card img-card" key={item._id}>
              <img src={imageUrl(item.image)} alt="Carousel" loading="lazy" />
              <div className="img-foot">
                <small title={item.image}>{item.image.split('/').pop()}</small>
                <button className="btn btn-danger btn-sm" onClick={() => handleDelete(item._id)} disabled={deleting === item._id}>
                  {deleting === item._id ? '…' : 'Delete'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </Layout>
  );
}
