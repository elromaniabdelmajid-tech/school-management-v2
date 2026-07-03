import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit, Trash2, Package, ArrowDown, ArrowUp, AlertTriangle, Search } from 'lucide-react';
import { stockService } from '../../services/stockService';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import DataTable from '../../components/common/DataTable';
import SearchInput from '../../components/common/SearchInput';
import Modal from '../../components/common/Modal';
import Badge from '../../components/common/Badge';
import Pagination from '../../components/common/Pagination';
import toast from 'react-hot-toast';
import { formatCurrency } from '../../utils/helpers';

export default function StockList() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [showMovement, setShowMovement] = useState(null);
  const [editProduct, setEditProduct] = useState(null);
  const [form, setForm] = useState({ name: '', category: 'FOURNITURE', description: '', quantity: 0, minQuantity: 5, unit: 'pièce', price: 0, location: '' });
  const [movForm, setMovForm] = useState({ type: 'IN', quantity: 1, reason: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['stocks', page, search],
    queryFn: () => stockService.getAll({ page, limit: 10, search }),
  });

  const createMutation = useMutation({
    mutationFn: (d) => stockService.create(d),
    onSuccess: () => { toast.success('Produit créé'); setShowForm(false); queryClient.invalidateQueries(['stocks']); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => stockService.update(id, data),
    onSuccess: () => { toast.success('Mis à jour'); setEditProduct(null); setShowForm(false); queryClient.invalidateQueries(['stocks']); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => stockService.delete(id),
    onSuccess: () => { toast.success('Supprimé'); queryClient.invalidateQueries(['stocks']); },
  });

  const movementMutation = useMutation({
    mutationFn: (d) => stockService.addMovement(d),
    onSuccess: () => { toast.success('Mouvement enregistré'); setShowMovement(null); queryClient.invalidateQueries(['stocks']); },
    onError: (e) => toast.error(e.response?.data?.message),
  });

  const stats = data?.data?.stats || {};
  const products = data?.data?.products || [];

  const columns = [
    { key: 'name', label: 'Produit', sortable: true, render: (r) => <div><p className="font-medium">{r.name}</p><p className="text-xs text-gray-500">{r.category}</p></div> },
    { key: 'quantity', label: 'Qté', render: (r) => <span className={`font-bold ${r.quantity <= r.minQuantity ? 'text-red-600' : ''}`}>{r.quantity} {r.unit}</span> },
    { key: 'price', label: 'Prix', render: (r) => formatCurrency(r.price) },
    { key: 'location', label: 'Emplacement', render: (r) => r.location || '--' },
    { key: 'status', label: 'Statut', render: (r) => r.quantity <= r.minQuantity ? <Badge variant="danger"><AlertTriangle className="h-3 w-3 mr-1" />Faible</Badge> : <Badge variant="success">OK</Badge> },
    { key: 'actions', label: 'Actions', render: (r) => (
      <div className="flex space-x-1">
        <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); setShowMovement(r); }}><Package className="h-3 w-3" /></Button>
        <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); setEditProduct(r); setForm({ name: r.name, category: r.category, description: r.description || '', quantity: r.quantity, minQuantity: r.minQuantity, unit: r.unit, price: r.price, location: r.location || '' }); setShowForm(true); }}><Edit className="h-3 w-3" /></Button>
        <Button size="sm" variant="ghost" className="text-red-600" onClick={(e) => { e.stopPropagation(); if (confirm('Supprimer ?')) deleteMutation.mutate(r.id); }}><Trash2 className="h-3 w-3" /></Button>
      </div>
    )},
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title="Gestion du Stock" description="Inventaire et mouvements"
        actions={<Button size="sm" onClick={() => { setEditProduct(null); setForm({ name: '', category: 'FOURNITURE', description: '', quantity: 0, minQuantity: 5, unit: 'pièce', price: 0, location: '' }); setShowForm(true); }}><Plus className="h-4 w-4 mr-2" />Nouveau produit</Button>} />

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card><p className="text-sm text-gray-500">Produits</p><p className="text-2xl font-bold">{stats.total || 0}</p></Card>
        <Card><p className="text-sm text-gray-500">Valeur stock</p><p className="text-2xl font-bold">{formatCurrency(stats.totalValue)}</p></Card>
        <Card><p className="text-sm text-gray-500">Qté totale</p><p className="text-2xl font-bold">{stats.totalQuantity}</p></Card>
        <Card className="border-red-200"><p className="text-sm text-red-500">Stock faible</p><p className="text-2xl font-bold text-red-600">{stats.lowStock || 0}</p></Card>
      </div>

      <SearchInput value={search} onChange={setSearch} placeholder="Rechercher un produit..." />

      <DataTable columns={columns} data={products} loading={isLoading} emptyMessage="Aucun produit" />

      {data?.data?.pagination && (
        <Pagination
          currentPage={data.data.pagination.page}
          totalPages={data.data.pagination.pages}
          totalItems={data.data.pagination.total}
          itemsPerPage={data.data.pagination.limit}
          onPageChange={setPage}
        />
      )}

     {/* Modal formulaire produit */}
<Modal
  isOpen={showForm}
  onClose={() => setShowForm(false)}
  title={editProduct ? 'Modifier' : 'Nouveau produit'}
  footer={
    <>
      <Button variant="secondary" onClick={() => setShowForm(false)}>
        Annuler
      </Button>

      <Button
        onClick={() =>
          editProduct
            ? updateMutation.mutate({ id: editProduct.id, data: form })
            : createMutation.mutate(form)
        }
      >
        {editProduct ? 'Mettre à jour' : 'Créer'}
      </Button>
    </>
  }
>
  <div className="grid grid-cols-2 gap-4">

    <div className="col-span-2">
      <label className="block text-sm font-medium mb-1">
        Nom *
      </label>
      <input
        value={form.name}
        onChange={e => setForm({ ...form, name: e.target.value })}
        className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
      />
    </div>

    <div>
      <label className="block text-sm font-medium mb-1">
        Catégorie
      </label>
      <select
        value={form.category}
        onChange={e => setForm({ ...form, category: e.target.value })}
        className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
      >
        <option value="FOURNITURE">Fourniture</option>
        <option value="MATERIEL">Matériel</option>
        <option value="ALIMENTAIRE">Alimentaire</option>
        <option value="ENTRETIEN">Entretien</option>
        <option value="AUTRE">Autre</option>
      </select>
    </div>

    <div>
      <label className="block text-sm font-medium mb-1">
        Unité
      </label>
      <input
        value={form.unit}
        onChange={e => setForm({ ...form, unit: e.target.value })}
        className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
      />
    </div>

    {/* ⭐ Quantité initiale */}
    <div>
      <label className="block text-sm font-medium mb-1">
        Quantité
      </label>
      <input
        type="number"
        value={form.quantity}
        onChange={e =>
          setForm({
            ...form,
            quantity: parseInt(e.target.value) || 0
          })
        }
        className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
      />
    </div>

    {/* ⭐ Quantité minimale */}
    <div>
      <label className="block text-sm font-medium mb-1">
        Qté min
      </label>
      <input
        type="number"
        value={form.minQuantity}
        onChange={e =>
          setForm({
            ...form,
            minQuantity: parseInt(e.target.value) || 0
          })
        }
        className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
      />
    </div>

    {/* ⭐ Prix */}
    <div>
      <label className="block text-sm font-medium mb-1">
        Prix unitaire
      </label>
      <input
        type="number"
        step="0.01"
        value={form.price}
        onChange={e =>
          setForm({
            ...form,
            price: parseFloat(e.target.value) || 0
          })
        }
        className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
      />
    </div>

    <div className="col-span-2">
      <label className="block text-sm font-medium mb-1">
        Emplacement
      </label>
      <input
        value={form.location}
        onChange={e => setForm({ ...form, location: e.target.value })}
        className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"
      />
    </div>

  </div>
</Modal>

      {/* Modal mouvement */}
      <Modal isOpen={!!showMovement} onClose={() => setShowMovement(null)} title={`Mouvement - ${showMovement?.name}`} footer={<><Button variant="secondary" onClick={() => setShowMovement(null)}>Annuler</Button><Button onClick={() => movementMutation.mutate({ productId: showMovement.id, ...movForm })}>Enregistrer</Button></>}>
        <div className="space-y-4">
          <p className="text-sm text-gray-500">Stock actuel : <span className="font-bold">{showMovement?.quantity} {showMovement?.unit}</span></p>
          <div className="flex gap-4">
            <button onClick={() => setMovForm({...movForm, type: 'IN'})} className={`flex-1 p-3 rounded-lg border-2 ${movForm.type === 'IN' ? 'border-green-500 bg-green-50' : ''}`}><ArrowDown className="h-5 w-5 mx-auto text-green-600" /><p className="text-sm font-medium mt-1">Entrée</p></button>
            <button onClick={() => setMovForm({...movForm, type: 'OUT'})} className={`flex-1 p-3 rounded-lg border-2 ${movForm.type === 'OUT' ? 'border-red-500 bg-red-50' : ''}`}><ArrowUp className="h-5 w-5 mx-auto text-red-600" /><p className="text-sm font-medium mt-1">Sortie</p></button>
          </div>
          <div><label className="block text-sm font-medium mb-1">Quantité</label><input type="number" value={movForm.quantity} onChange={e => setMovForm({...movForm, quantity: parseInt(e.target.value) || 0})} className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" /></div>
          <div><label className="block text-sm font-medium mb-1">Motif</label><input value={movForm.reason} onChange={e => setMovForm({...movForm, reason: e.target.value})} className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" placeholder="Raison du mouvement..." /></div>
        </div>
      </Modal>
    </div>
  );
}