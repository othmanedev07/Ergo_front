import api from "services/api";

export interface Fournisseur {
  id: number;
  nom_fournisseur: string;
  email: string | null;
  telephone: string | null;
  adresse: string | null;
  ice: string | null;
  if: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface FournisseurCreateRequest {
  nom_fournisseur: string;
  email?: string | null;
  telephone?: string | null;
  adresse?: string | null;
  ice?: string | null;
  if?: string | null;
}

export type FournisseurUpdateRequest = FournisseurCreateRequest;

type FournisseurResponse = { data: Fournisseur };
type FournisseurListResponse = { data: Fournisseur[] };

const BASE = "/api/fournisseurs";

export const fournisseursService = {
  list: async (): Promise<Fournisseur[]> => {
    const response = await api.get<FournisseurListResponse>(BASE);
    return response.data.data;
  },
  get: async (id: number): Promise<Fournisseur> => {
    const response = await api.get<FournisseurResponse>(`${BASE}/${id}`);
    return response.data.data;
  },
  create: async (payload: FournisseurCreateRequest): Promise<Fournisseur> => {
    const response = await api.post<FournisseurResponse>(BASE, payload);
    return response.data.data;
  },
  update: async (
    id: number,
    payload: FournisseurUpdateRequest
  ): Promise<Fournisseur> => {
    const response = await api.put<FournisseurResponse>(
      `${BASE}/${id}`,
      payload
    );
    return response.data.data;
  },
  archive: async (id: number): Promise<Fournisseur> => {
    const response = await api.put<FournisseurResponse>(
      `${BASE}/${id}/archiver`
    );
    return response.data.data;
  },
};
