// ALFARAS Brand Detail → redirect to Treasury chamber
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function BrandDetailPage() {
  const navigate = useNavigate();
  useEffect(() => { navigate('/treasury', { replace: true }); }, [navigate]);
  return null;
}
