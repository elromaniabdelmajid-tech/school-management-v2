import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit, Trash2, Utensils, Users, FileText } from 'lucide-react';
import { cantineService } from '../../services/cantineService';
import { studentService } from '../../services/studentService';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import SearchInput from '../../components/common/SearchInput';
import Modal from '../../components/common/Modal';
import Badge from '../../components/common/Badge';
import Pagination from '../../components/common/Pagination';
import toast from 'react-hot-toast';
import { formatCurrency } from '../../utils/helpers';

export default function CantineList() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [showStudents, setShowStudents] = useState(null);
  const [editItem, setEditItem] = useState(null);
  const [form, setForm] = useState({ name: '', description: '', fee: 0 });
  const [assignForm, setAssignForm] = useState({ studentId: '' });

  const { data } = useQuery({ queryKey: ['cantines', page, search], queryFn: () => cantineService.getAll({ page, limit: 6, search }) });
  const { data: studentsData } = useQuery({ queryKey: ['students-all'], queryFn: () => studentService.getAll({ limit: 200 }) });

  const createMutation = useMutation({ mutationFn: (d) => cantineService.create(d), onSuccess: () => { toast.success('Service créé'); setShowForm(false); queryClient.invalidateQueries(['cantines']); } });
  const updateMutation = useMutation({ mutationFn: ({ id, data }) => cantineService.update(id, data), onSuccess: () => { toast.success('Mis à jour'); setEditItem(null); setShowForm(false); queryClient.invalidateQueries(['cantines']); } });
  const deleteMutation = useMutation({ mutationFn: (id) => cantineService.delete(id), onSuccess: () => { toast.success('Supprimé'); queryClient.invalidateQueries(['cantines']); } });
  const assignMutation = useMutation({ mutationFn: (d) => cantineService.assignStudent(d), onSuccess: () => { toast.success('Élève inscrit'); queryClient.invalidateQueries(['cantines']); setAssignForm({ studentId: '' }); }, onError: (e) => toast.error(e.response?.data?.message) });
  const removeMutation = useMutation({ mutationFn: (id) => cantineService.removeStudent(id), onSuccess: () => { toast.success('Élève retiré'); queryClient.invalidateQueries(['cantines']); } });

  const handleExportPdf = (id) => {
    cantineService.exportPdf(id).then(blob => {
      const url = window.URL.createObjectURL(blob);
      window.open(url);
    }).catch(() => toast.error('Erreur export PDF'));
  };

  const cantines = data?.data?.cantines || [];

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title="Cantine Scolaire" description="Gérez les services de restauration"
        actions={<Button size="sm" onClick={() => { setEditItem(null); setForm({ name: '', description: '', fee: 0 }); setShowForm(true); }}><Plus className="h-4 w-4 mr-2" />Nouveau service</Button>} />
      <SearchInput value={search} onChange={setSearch} placeholder="Rechercher..." className="max-w-md" />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {cantines.map(c => (
          <Card key={c.id} className="hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg"><Utensils className="h-6 w-6 text-orange-600" /></div>
                <div><h3 className="font-bold text-lg">{c.name}</h3><p className="text-sm text-gray-500">{c.description || 'Service de cantine'}</p></div>
              </div>
              <Badge variant={c.isActive ? 'success' : 'danger'}>{c.isActive ? 'Actif' : 'Inactif'}</Badge>
            </div>
            <div className="space-y-2 text-sm mb-4">
              <div className="flex items-center"><Users className="h-4 w-4 mr-2" />{c._count?.students || 0} élèves</div>
              <div className="font-semibold text-orange-600">{formatCurrency(c.fee)} / repas</div>
            </div>
            <div className="flex space-x-2">
              <Button size="sm" variant="outline" onClick={() => setShowStudents(c)}><Users className="h-3 w-3 mr-1" />Élèves</Button>
              <Button size="sm" variant="outline" onClick={() => handleExportPdf(c.id)}><FileText className="h-3 w-3" /></Button>
              <Button size="sm" variant="ghost" onClick={() => { setEditItem(c); setForm({ name: c.name, description: c.description || '', fee: c.fee }); setShowForm(true); }}><Edit className="h-3 w-3" /></Button>
              <Button size="sm" variant="ghost" className="text-red-600" onClick={() => { if (confirm('Supprimer ?')) deleteMutation.mutate(c.id); }}><Trash2 className="h-3 w-3" /></Button>
            </div>
          </Card>
        ))}
        {cantines.length === 0 && <div className="col-span-full text-center py-12 text-gray-500">Aucun service trouvé</div>}
      </div>

      {data?.data?.pagination && <Pagination currentPage={data.data.pagination.page} totalPages={data.data.pagination.pages} totalItems={data.data.pagination.total} itemsPerPage={data.data.pagination.limit} onPageChange={setPage} />}

      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={editItem ? 'Modifier' : 'Nouveau service'} footer={<><Button variant="secondary" onClick={() => setShowForm(false)}>Annuler</Button><Button onClick={() => { const data = { ...form, fee: parseFloat(form.fee) || 0 }; editItem ? updateMutation.mutate({ id: editItem.id, data }) : createMutation.mutate(data); }}>{editItem ? 'Mettre à jour' : 'Créer'}</Button></>}>
        <div className="space-y-4">
          <div><label className="block text-sm font-medium mb-1">Nom *</label><input value={form.name} onChange={e => setForm({...form, name: e.target.value})} className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" /></div>
          <div><label className="block text-sm font-medium mb-1">Description</label><textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} rows={2} className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" /></div>
          <div><label className="block text-sm font-medium mb-1">Prix (MAD)</label><input type="number" value={form.fee} onChange={e => setForm({...form, fee: parseFloat(e.target.value) || 0})} className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" /></div>
        </div>
      </Modal>

      <Modal isOpen={!!showStudents} onClose={() => setShowStudents(null)} title={`Élèves - ${showStudents?.name}`} size="lg" footer={<Button variant="secondary" onClick={() => setShowStudents(null)}>Fermer</Button>}>
        <div className="space-y-4">
          <div className="flex gap-2">
            <select value={assignForm.studentId} onChange={e => setAssignForm({ studentId: e.target.value })} className="flex-1 px-3 py-2 border rounded-lg dark:bg-gray-700">
              <option value="">Ajouter un élève...</option>
              {studentsData?.data?.students?.map(s => <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>)}
            </select>
            <Button size="sm" onClick={() => assignMutation.mutate({ cantineId: showStudents.id, studentId: assignForm.studentId })} disabled={!assignForm.studentId}>Ajouter</Button>
          </div>
          <div className="divide-y">
            {showStudents?.students?.filter(s => s.isActive).map(cs => (
              <div key={cs.id} className="flex items-center justify-between py-2">
                <div><p className="font-medium">{cs.student?.firstName} {cs.student?.lastName}</p><p className="text-xs text-gray-500">{cs.student?.studentId}</p></div>
                <Button size="sm" variant="danger" onClick={() => removeMutation.mutate(cs.id)}><Trash2 className="h-3 w-3" /></Button>
              </div>
            ))}
          </div>
        </div>
      </Modal>
    </div>
  );
}