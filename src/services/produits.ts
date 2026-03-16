import api from "services/api";

export type ProduitActive = "oui" | "non";

export interface Produit {
  id: number;
  nom_produit: string;
  description: string | null;
  active: ProduitActive;
  composant: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface ProduitCreateRequest {
  nom_produit: string;
  description?: string | null;
  active: ProduitActive;
  composant?: string | null;
}

export type ProduitUpdateRequest = ProduitCreateRequest;

type ProduitResponse = { data: Produit };
type ProduitListResponse = { data: Produit[] };

export const produitsService = {
  list: async (): Promise<Produit[]> => {
    const response = await api.get<ProduitListResponse>("/api/produits");
    return response.data.data;
  },
  get: async (id: number): Promise<Produit> => {
    const response = await api.get<ProduitResponse>(`/api/produits/${id}`);
    return response.data.data;
  },
  create: async (payload: ProduitCreateRequest): Promise<Produit> => {
    const response = await api.post<ProduitResponse>("/api/produits", payload);
    return response.data.data;
  },
  update: async (id: number, payload: ProduitUpdateRequest): Promise<Produit> => {
    const response = await api.put<ProduitResponse>(`/api/produits/${id}`, payload);
    return response.data.data;
  },
  remove: async (id: number): Promise<void> => {
    await api.delete(`/api/produits/${id}`);
  },
  archive: async (id: number): Promise<Produit> => {
    const response = await api.put<ProduitResponse>(`/api/produits/${id}/archiver`);
    return response.data.data;
  },
};

