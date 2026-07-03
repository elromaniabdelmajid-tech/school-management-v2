import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit, Trash2, Mail, Phone } from 'lucide-react';
import { staffService } from '../../services/staffService';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import SearchInput from '../../components/common/SearchInput';
import Modal from '../../components/common/Modal';
import Badge from '../../components/common/Badge';
import Pagination from '../../components/common/Pagination';
import toast from 'react-hot-toast';

const POSITIONS = ['Administratif', 'Technicien', 'Agent entretien', 'Sécurité', 'Bibliothécaire', 'Infirmier', 'Comptable', 'Secrétaire', 'Directeur', 'Autre'];

export default function StaffList() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '', password: '', phone: '', position: 'Administratif' });

  const { data, isLoading } = useQuery({
    queryKey: ['staff', page, search],
    queryFn: () => staffService.getAll({ page, limit: 8, search }),
  });

  const createMutation = useMutation({
    mutationFn: (d) => staffService.create(d),
    onSuccess: () => { toast.success('Personnel créé'); setShowForm(false); queryClient.invalidateQueries(['staff']); },
    onError: (e) => toast.error(e.response?.data?.message),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => staffService.update(id, data),
    onSuccess: () => { toast.success('Mis à jour'); setEditItem(null); setShowForm(false); queryClient.invalidateQueries(['staff']); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => staffService.delete(id),
    onSuccess: () => { toast.success('Supprimé'); queryClient.invalidateQueries(['staff']); },
  });

  const staffList = data?.data?.staff || [];
  const total = data?.data?.pagination?.total || 0;

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title="Personnel" description="Gérez le personnel administratif et technique"
        actions={<Button size="sm" onClick={() => { setEditItem(null); setForm({ firstName: '', lastName: '', email: '', password: '', phone: '', position: 'Administratif' }); setShowForm(true); }}><Plus className="h-4 w-4 mr-2" />Nouveau membre</Button>} />

      <SearchInput value={search} onChange={setSearch} placeholder="Rechercher..." className="max-w-md" />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {staffList.map(s => (
          <Card key={s.id} className="hover:shadow-md transition-shadow text-center">
            <div className="flex flex-col items-center">
              <div className="h-16 w-16 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center mb-3">
                <span className="text-indigo-600 font-bold text-xl">{s.firstName?.[0]}{s.lastName?.[0]}</span>
              </div>
              <h3 className="font-bold text-lg">{s.firstName} {s.lastName}</h3>
              <Badge variant="info" className="mt-1">{s.position}</Badge>
              <div className="mt-3 space-y-1 text-sm text-gray-500 w-full">
                <div className="flex items-center justify-center"><Mail className="h-4 w-4 mr-1" />{s.user?.email || 'N/A'}</div>
                <div className="flex items-center justify-center"><Phone className="h-4 w-4 mr-1" />{s.phone || 'N/A'}</div>
              </div>
              <div className="flex justify-center space-x-2 mt-4">
                <Button size="sm" variant="ghost" onClick={() => { setEditItem(s); setForm({ firstName: s.firstName, lastName: s.lastName, email: s.user?.email || '', password: '', phone: s.phone || '', position: s.position }); setShowForm(true); }}><Edit className="h-3 w-3" /></Button>
                <Button size="sm" variant="ghost" className="text-red-600" onClick={() => { if (confirm('Supprimer ?')) deleteMutation.mutate(s.id); }}><Trash2 className="h-3 w-3" /></Button>
              </div>
            </div>
          </Card>
        ))}
        {staffList.length === 0 && !isLoading && (
          <div className="col-span-full text-center py-12 text-gray-500">Aucun membre du personnel</div>
        )}
      </div>

      {data?.data?.pagination && (
        <Pagination
          currentPage={data.data.pagination.page}
          totalPages={data.data.pagination.pages}
          totalItems={data.data.pagination.total}
          itemsPerPage={data.data.pagination.limit}
          onPageChange={setPage}
        />
      )}

      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={editItem ? 'Modifier' : 'Nouveau membre'} footer={<><Button variant="secondary" onClick={() => setShowForm(false)}>Annuler</Button><Button onClick={() => editItem ? updateMutation.mutate({ id: editItem.id, data: form }) : createMutation.mutate(form)}>{editItem ? 'Mettre à jour' : 'Créer'}</Button></>}>
        <div className="grid grid-cols-2 gap-4">
          <div><label className="block text-sm font-medium mb-1">Prénom *</label><input value={form.firstName} onChange={e => setForm({...form, firstName: e.target.value})} className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" /></div>
          <div><label className="block text-sm font-medium mb-1">Nom *</label><input value={form.lastName} onChange={e => setForm({...form, lastName: e.target.value})} className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" /></div>
          <div><label className="block text-sm font-medium mb-1">Email</label><input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" /></div>
          <div><label className="block text-sm font-medium mb-1">{editItem ? 'Nouveau mdp' : 'Mot de passe'}</label><input type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" placeholder={editItem ? 'Laisser vide' : ''} /></div>
          <div><label className="block text-sm font-medium mb-1">Téléphone</label><input value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" /></div>
          <div><label className="block text-sm font-medium mb-1">Poste *</label><select value={form.position} onChange={e => setForm({...form, position: e.target.value})} className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600">{POSITIONS.map(p => <option key={p} value={p}>{p}</option>)}</select></div>
        </div>
      </Modal>
    </div>
  );
}