import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Col,
  Form,
  Modal,
  Row,
  Spinner,
  Table,
} from "react-bootstrap";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { PageHeading } from "widgets";
import {
  purchaseOrdersService,
  type PurchaseOrder,
  type PurchaseOrderCreateRequest,
} from "services/purchaseOrders";
import { fournisseursService, type Fournisseur } from "services/fournisseurs";

type DetailForm = {
  produit_id: string;
  quantite_commandee: string;
  lot_size: string;
};

type FormState = {
  fournisseur_id: string;
  date_commande: string;
  date_livraison: string;
  date_creation: string;
  status: string;
  date_livraison_reel: string;
  total_order_amount: string;
  details: DetailForm[];
};

const defaultForm: FormState = {
  fournisseur_id: "",
  date_commande: "",
  date_livraison: "",
  date_creation: "",
  status: "",
  date_livraison_reel: "",
  total_order_amount: "",
  details: [{ produit_id: "", quantite_commandee: "", lot_size: "" }],
};

const PAGE_SIZE = 10;

const toDateOnly = (value: string | null | undefined) => {
  if (!value) return "";
  return /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : value;
};

const Commandes = () => {
  const navigate = useNavigate();
  const [items, setItems] = useState<PurchaseOrder[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [fournisseurs, setFournisseurs] = useState<Fournisseur[]>([]);
  const [isRefLoading, setIsRefLoading] = useState(false);

  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<PurchaseOrder | null>(null);
  const [form, setForm] = useState<FormState>(defaultForm);
  const [isSingleProduct, setIsSingleProduct] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const getApiErrorMessage = (err: unknown, fallback: string) => {
    if (axios.isAxiosError(err)) {
      const data = err.response?.data;
      const apiMessage =
        typeof data === "object" &&
        data !== null &&
        "message" in data &&
        typeof (data as { message?: unknown }).message === "string"
          ? (data as { message: string }).message
          : null;

      if (err.response?.status === 422) {
        const errors =
          typeof data === "object" &&
          data !== null &&
          "errors" in data &&
          typeof (data as { errors?: unknown }).errors === "object" &&
          (data as { errors?: unknown }).errors !== null
            ? (data as { errors: Record<string, unknown> }).errors
            : null;

        const first =
          errors &&
          Object.values(errors)
            .flatMap((v) => (Array.isArray(v) ? v : []))
            .find((v) => typeof v === "string");

        return first ? `Erreur de validation : ${first}` : "Erreur de validation";
      }

      if (apiMessage) return apiMessage;
      if (err.code === "ECONNABORTED") return "Délai de connexion dépassé";
      if (!err.response) return "Impossible de contacter le serveur";
      return `Erreur serveur (HTTP ${err.response.status})`;
    }

    if (err instanceof Error) return err.message || fallback;
    return fallback;
  };

  const refresh = async () => {
    setError(null);
    setIsLoading(true);
    try {
      const list = await purchaseOrdersService.list();
      const byId = new Map<number, PurchaseOrder>();
      for (const po of list) {
        const existing = byId.get(po.id);
        if (!existing) {
          byId.set(po.id, po);
        } else {
          const mergedDetails = [
            ...(existing.details ?? []),
            ...(po.details ?? []),
          ];
          const uniqueDetails =
            mergedDetails.length > 0
              ? Array.from(
                  new Map(mergedDetails.map((d) => [d.id, d])).values()
                )
              : undefined;
          byId.set(po.id, {
            ...existing,
            ...po,
            details: uniqueDetails,
          });
        }
      }
      setItems(Array.from(byId.values()));
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const data = err.response?.data;
        const apiMessage =
          typeof data === "object" &&
          data !== null &&
          "message" in data &&
          typeof (data as { message?: unknown }).message === "string"
            ? (data as { message: string }).message
            : null;
        setError(apiMessage || err.message || "Erreur de chargement");
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Erreur de chargement");
      }
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const refreshRefs = async () => {
    setIsRefLoading(true);
    try {
      const [fs] = await Promise.all([fournisseursService.list()]);
      setFournisseurs(fs);
    } catch (err) {
      if (axios.isAxiosError(err)) {
        setError(err.message || "Erreur de chargement");
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Erreur de chargement");
      }
    } finally {
      setIsRefLoading(false);
    }
  };

  useEffect(() => {
    refreshRefs();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((po) => po.numero.toLowerCase().includes(q));
  }, [items, query]);

  useEffect(() => {
    setPage(1);
  }, [query]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paged = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, currentPage]);

  const openCreate = () => {
    setEditing(null);
    setForm(defaultForm);
    setIsSingleProduct(true);
    setSaveError(null);
    setIsModalOpen(true);
  };

  const openEdit = (po: PurchaseOrder) => {
    setEditing(po);
    const details =
      po.details && po.details.length > 0
        ? po.details.map((d) => ({
            produit_id: String(d.produit_id ?? ""),
            quantite_commandee: String(d.quantite_commandee ?? ""),
            lot_size: String(d.lot_size ?? ""),
          }))
        : [{ produit_id: "", quantite_commandee: "", lot_size: "" }];
    setIsSingleProduct(details.length <= 1);
    setForm({
      fournisseur_id: String(po.fournisseur_id ?? ""),
      date_commande: toDateOnly(po.date_commande),
      date_livraison: toDateOnly(po.date_livraison),
      date_creation: toDateOnly(po.date_creation),
      status: po.status ?? "",
      date_livraison_reel: toDateOnly(po.date_livraison_reel),
      total_order_amount: po.total_order_amount ?? "",
      details,
    });
    setSaveError(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    if (isSaving) return;
    setIsModalOpen(false);
  };

  const addDetailRow = () => {
    if (isSingleProduct) return;
    setForm((s) => ({
      ...s,
      details: [...s.details, { produit_id: "", quantite_commandee: "", lot_size: "" }],
    }));
  };

  const removeDetailRow = (idx: number) => {
    if (isSingleProduct) return;
    setForm((s) => ({
      ...s,
      details: s.details.length <= 1 ? s.details : s.details.filter((_, i) => i !== idx),
    }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSaveError(null);
    try {
      const fournisseurId = Number(form.fournisseur_id);
      if (!Number.isFinite(fournisseurId) || fournisseurId <= 0) {
        setSaveError("Le fournisseur est obligatoire");
        return;
      }
      if (!form.date_commande) {
        setSaveError("La date de commande est obligatoire");
        return;
      }
      if (!form.date_livraison) {
        setSaveError("La date de livraison est obligatoire");
        return;
      }

      const details: PurchaseOrderCreateRequest["details"] = [];
      for (let i = 0; i < form.details.length; i++) {
        const row = form.details[i];
        const hasAny =
          row.produit_id.trim() ||
          row.quantite_commandee.trim() ||
          row.lot_size.trim();
        if (!hasAny) continue;

        const produitId = Number(row.produit_id);
        const quantiteCommandee = Number(row.quantite_commandee);
        const lotSize = Number(row.lot_size);

        if (!Number.isFinite(produitId) || produitId <= 0) {
          setSaveError(`Ligne ${i + 1} : produit invalide`);
          return;
        }
        if (!Number.isFinite(quantiteCommandee) || quantiteCommandee <= 0) {
          setSaveError(`Ligne ${i + 1} : quantité commandée invalide`);
          return;
        }
        if (!Number.isFinite(lotSize) || lotSize <= 0) {
          setSaveError(`Ligne ${i + 1} : taille de lot invalide`);
          return;
        }

        details.push({
          produit_id: produitId,
          quantite_commandee: quantiteCommandee,
          lot_size: lotSize,
        });
      }

      if (details.length === 0) {
        setSaveError("Au moins une ligne détail valide est obligatoire");
        return;
      }

      const payload: PurchaseOrderCreateRequest = {
        fournisseur_id: fournisseurId,
        date_commande: form.date_commande,
        date_livraison: form.date_livraison,
        date_creation: form.date_creation ? form.date_creation : null,
        status: form.status ? form.status : null,
        date_livraison_reel: form.date_livraison_reel ? form.date_livraison_reel : null,
        total_order_amount: form.total_order_amount ? form.total_order_amount : null,
        details,
      };

      if (editing) {
        await purchaseOrdersService.update(editing.id, payload);
      } else {
        await purchaseOrdersService.create(payload);
      }

      setIsModalOpen(false);
      await refresh();
    } catch (err) {
      setSaveError(getApiErrorMessage(err, "Erreur lors de l'enregistrement"));
    } finally {
      setIsSaving(false);
    }
  };

  const handleArchive = async (po: PurchaseOrder) => {
    const ok = window.confirm(`Archiver la commande "${po.numero}" ?`);
    if (!ok) return;
    try {
      const full = await purchaseOrdersService.get(po.id);
      const details =
        full.details && full.details.length > 0
          ? full.details
          : await purchaseOrdersService.listDetails(po.id);

      if (!details || details.length === 0) {
        setError("Impossible d'archiver: détails manquants");
        return;
      }

      await purchaseOrdersService.update(po.id, {
        fournisseur_id: full.fournisseur_id,
        date_commande: toDateOnly(full.date_commande),
        date_livraison: toDateOnly(full.date_livraison),
        date_creation: toDateOnly(full.date_creation) || null,
        status: "archive",
        date_livraison_reel: toDateOnly(full.date_livraison_reel) || null,
        details: details.map((d) => ({
          produit_id: d.produit_id,
          quantite_commandee: d.quantite_commandee,
          lot_size: d.lot_size,
        })),
      });
      await refresh();
    } catch (err) {
      if (axios.isAxiosError(err)) {
        const data = err.response?.data;
        const apiMessage =
          typeof data === "object" &&
          data !== null &&
          "message" in data &&
          typeof (data as { message?: unknown }).message === "string"
            ? (data as { message: string }).message
            : null;
        setError(apiMessage || err.message || "Erreur archivage");
      } else if (err instanceof Error) {
        setError(err.message);
      } else {
        setError("Erreur archivage");
      }
    }
  };

  return (
    <Row className="p-6">
      <Col xs={12}>
        <PageHeading heading="Commandes" />

        <Card className="mb-4">
          <Card.Body>
            <Row className="g-2 align-items-center">
              <Col md={6}>
                <Form.Control
                  placeholder="Rechercher par numéro..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </Col>
              <Col md="auto" className="ms-md-auto">
                <div className="d-flex gap-2">
                  <Button
                    variant="outline-secondary"
                    onClick={() => navigate("/pages/detail-commandes")}
                  >
                    Voir détails
                  </Button>
                  <Button onClick={openCreate}>Ajouter</Button>
                </div>
              </Col>
            </Row>
          </Card.Body>
        </Card>

        {error && (
          <Alert variant="danger" className="mb-3">
            {error}
          </Alert>
        )}

        <Card>
          <Card.Body>
            {isLoading ? (
              <div className="d-flex align-items-center gap-2">
                <Spinner animation="border" size="sm" />
                <span>Chargement...</span>
              </div>
            ) : (
              <>
                <Table responsive hover className="mb-3">
                  <thead>
                    <tr>
                      <th style={{ width: 80 }}>ID</th>
                      <th>Numéro</th>
                      <th>Status</th>
                      <th>Fournisseur</th>
                      <th>Date commande</th>
                      <th>Date livraison</th>
                      <th style={{ width: 180 }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paged.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="text-muted">
                          Aucune commande
                        </td>
                      </tr>
                    ) : (
                      paged.map((po) => (
                        <tr key={po.id}>
                          <td>{po.id}</td>
                          <td>{po.numero}</td>
                          <td className="text-muted">{po.status}</td>
                          <td className="text-muted">
                            {po.fournisseur?.nom_fournisseur || po.fournisseur_id}
                          </td>
                          <td className="text-muted">
                            {toDateOnly(po.date_commande)}
                          </td>
                          <td className="text-muted">
                            {toDateOnly(po.date_livraison)}
                          </td>
                          <td>
                            <div className="d-flex gap-2">
                              <Button
                                size="sm"
                                variant="outline-primary"
                                onClick={() => openEdit(po)}
                              >
                                Modifier
                              </Button>
                              <Button
                                size="sm"
                                variant="outline-secondary"
                                onClick={() =>
                                  navigate(
                                    `/pages/detail-commandes?purchase_order_id=${po.id}`
                                  )
                                }
                              >
                                Voir détails
                              </Button>
                              <Button
                                size="sm"
                                variant="outline-danger"
                                onClick={() => handleArchive(po)}
                              >
                                Supprimer
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </Table>

                <div className="d-flex justify-content-between align-items-center">
                  <div className="text-muted">
                    {filtered.length} commande(s) — Page {currentPage} / {totalPages}
                  </div>
                  <div className="d-flex gap-2">
                    <Button
                      size="sm"
                      variant="outline-secondary"
                      disabled={currentPage <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      Précédent
                    </Button>
                    <Button
                      size="sm"
                      variant="outline-secondary"
                      disabled={currentPage >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    >
                      Suivant
                    </Button>
                  </div>
                </div>
              </>
            )}
          </Card.Body>
        </Card>
      </Col>

      <Modal show={isModalOpen} onHide={closeModal} centered size="lg">
        <Modal.Header closeButton={!isSaving}>
          <Modal.Title>
            {editing ? "Modifier commande" : "Ajouter commande"}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {saveError && <Alert variant="danger">{saveError}</Alert>}

          <Row className="g-3">
            <Col md={4}>
              <Form.Group controlId="fournisseur_id">
                <Form.Label>Fournisseur</Form.Label>
                <Form.Select
                  value={form.fournisseur_id}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, fournisseur_id: e.target.value }))
                  }
                  disabled={isSaving || isRefLoading}
                  required
                >
                  <option value="">-- Choisir fournisseur --</option>
                  {fournisseurs.map((f) => (
                    <option key={f.id} value={String(f.id)}>
                      {f.nom_fournisseur}
                    </option>
                  ))}
                </Form.Select>
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group controlId="date_commande">
                <Form.Label>Date commande</Form.Label>
                <Form.Control
                  type="date"
                  value={form.date_commande}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, date_commande: e.target.value }))
                  }
                  disabled={isSaving}
                  required
                />
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group controlId="date_livraison">
                <Form.Label>Date livraison</Form.Label>
                <Form.Control
                  type="date"
                  value={form.date_livraison}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, date_livraison: e.target.value }))
                  }
                  disabled={isSaving}
                  required
                />
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group controlId="date_creation">
                <Form.Label>Date création</Form.Label>
                <Form.Control
                  type="date"
                  value={form.date_creation}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, date_creation: e.target.value }))
                  }
                  disabled={isSaving}
                />
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group controlId="status">
                <Form.Label>Status</Form.Label>
                <Form.Control
                  value={form.status}
                  onChange={(e) =>
                    setForm((s) => ({ ...s, status: e.target.value }))
                  }
                  disabled={isSaving}
                />
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group controlId="date_livraison_reel">
                <Form.Label>Date livraison réel</Form.Label>
                <Form.Control
                  type="date"
                  value={form.date_livraison_reel}
                  onChange={(e) =>
                    setForm((s) => ({
                      ...s,
                      date_livraison_reel: e.target.value,
                    }))
                  }
                  disabled={isSaving}
                />
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group controlId="total_order_amount">
                <Form.Label>Montant total</Form.Label>
                <Form.Control
                  value={form.total_order_amount}
                  onChange={(e) =>
                    setForm((s) => ({
                      ...s,
                      total_order_amount: e.target.value,
                    }))
                  }
                  disabled={isSaving}
                  placeholder="Ex: 1250.00"
                />
              </Form.Group>
            </Col>
          </Row>

          <hr className="my-4" />

          <div className="d-flex justify-content-between align-items-center mb-3">
            <div className="fw-semibold">Détails</div>
            <div className="d-flex align-items-center gap-3">
              <Form.Check
                type="switch"
                id="single-product-switch"
                label="Produit unique"
                checked={isSingleProduct}
                onChange={(e) => {
                  const next = e.currentTarget.checked;
                  setIsSingleProduct(next);
                  if (next) {
                    setForm((s) => ({
                      ...s,
                      details:
                        s.details.length > 0
                          ? [s.details[0]]
                          : [{ produit_id: "", quantite_commandee: "", lot_size: "" }],
                    }));
                  }
                }}
                disabled={isSaving}
              />
              {!isSingleProduct && (
                <Button
                  size="sm"
                  variant="outline-primary"
                  onClick={addDetailRow}
                  disabled={isSaving}
                >
                  Ajouter ligne
                </Button>
              )}
            </div>
          </div>

          {isSingleProduct ? (
            <Row className="g-3">
              <Col md={4}>
                <Form.Group controlId="detail_produit_id">
                  <Form.Label>Produit ID</Form.Label>
                  <Form.Control
                    type="number"
                    value={form.details[0]?.produit_id ?? ""}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        details: [
                          {
                            ...(s.details[0] ?? {
                              produit_id: "",
                              quantite_commandee: "",
                              lot_size: "",
                            }),
                            produit_id: e.target.value,
                          },
                        ],
                      }))
                    }
                    disabled={isSaving}
                  />
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group controlId="detail_quantite_commandee">
                  <Form.Label>Quantité commandée</Form.Label>
                  <Form.Control
                    type="number"
                    value={form.details[0]?.quantite_commandee ?? ""}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        details: [
                          {
                            ...(s.details[0] ?? {
                              produit_id: "",
                              quantite_commandee: "",
                              lot_size: "",
                            }),
                            quantite_commandee: e.target.value,
                          },
                        ],
                      }))
                    }
                    disabled={isSaving}
                  />
                </Form.Group>
              </Col>
              <Col md={4}>
                <Form.Group controlId="detail_lot_size">
                  <Form.Label>Taille de lot</Form.Label>
                  <Form.Control
                    type="number"
                    value={form.details[0]?.lot_size ?? ""}
                    onChange={(e) =>
                      setForm((s) => ({
                        ...s,
                        details: [
                          {
                            ...(s.details[0] ?? {
                              produit_id: "",
                              quantite_commandee: "",
                              lot_size: "",
                            }),
                            lot_size: e.target.value,
                          },
                        ],
                      }))
                    }
                    disabled={isSaving}
                  />
                </Form.Group>
              </Col>
            </Row>
          ) : (
            <Table responsive size="sm" className="mb-0">
              <thead>
                <tr>
                  <th style={{ width: 140 }}>Produit ID</th>
                  <th style={{ width: 180 }}>Quantité commandée</th>
                  <th style={{ width: 140 }}>Taille de lot</th>
                  <th style={{ width: 60 }}></th>
                </tr>
              </thead>
              <tbody>
                {form.details.map((d, idx) => (
                  <tr key={idx}>
                    <td>
                      <Form.Control
                        type="number"
                        value={d.produit_id}
                        onChange={(e) =>
                          setForm((s) => ({
                            ...s,
                            details: s.details.map((x, i) =>
                              i === idx
                                ? { ...x, produit_id: e.target.value }
                                : x
                            ),
                          }))
                        }
                        disabled={isSaving}
                      />
                    </td>
                    <td>
                      <Form.Control
                        type="number"
                        value={d.quantite_commandee}
                        onChange={(e) =>
                          setForm((s) => ({
                            ...s,
                            details: s.details.map((x, i) =>
                              i === idx
                                ? { ...x, quantite_commandee: e.target.value }
                                : x
                            ),
                          }))
                        }
                        disabled={isSaving}
                      />
                    </td>
                    <td>
                      <Form.Control
                        type="number"
                        value={d.lot_size}
                        onChange={(e) =>
                          setForm((s) => ({
                            ...s,
                            details: s.details.map((x, i) =>
                              i === idx ? { ...x, lot_size: e.target.value } : x
                            ),
                          }))
                        }
                        disabled={isSaving}
                      />
                    </td>
                    <td className="text-end">
                      <Button
                        size="sm"
                        variant="outline-danger"
                        onClick={() => removeDetailRow(idx)}
                        disabled={isSaving || form.details.length <= 1}
                      >
                        ×
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={closeModal} disabled={isSaving}>
            Annuler
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            {isSaving ? "Enregistrement..." : "Enregistrer"}
          </Button>
        </Modal.Footer>
      </Modal>
    </Row>
  );
};

export default Commandes;
