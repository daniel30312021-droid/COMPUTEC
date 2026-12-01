import { useEffect, useState } from 'react';
import { api } from '../services/api.js';

export default function useServicos() {
  const [servicos, setServicos] = useState([]);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    api
      .get('/servicos')
      .then((d) => setServicos(d.servicos))
      .catch(() => setServicos([]))
      .finally(() => setCarregando(false));
  }, []);

  return { servicos, carregando };
}