// Legacy route — redirect to Treasury
import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export default function LuxePage() {
  const navigate = useNavigate();
  useEffect(() => { navigate('/treasury', { replace: true }); }, [navigate]);
  return null;
}
