import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit, Trash2, Bus, Users, Phone, User, FileText } from 'lucide-react';
import { transportService } from '../../services/transportService';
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

export default function TransportList() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [showStudents, setShowStudents] = useState(null);
  const [editRoute, setEditRoute] = useState(null);
  const [form, setForm] = useState({ routeName: '', vehicleNumber: '', driverName: '', driverPhone: '', capacity: 30, fee: 0, description: '' });
  const [assignForm, setAssignForm] = useState({ studentId: '' });

  const { data } = useQuery({
    queryKey: ['transports', page, search],
    queryFn: () => transportService.getAll({ page, limit: 6, search }),
  });

  const { data: studentsData } = useQuery({
    queryKey: ['students-all'],
    queryFn: () => studentService.getAll({ limit: 200 }),
  });

  const createMutation = useMutation({
    mutationFn: (d) => transportService.create(d),
    onSuccess: () => { toast.success('Route créée'); setShowForm(false); resetForm(); queryClient.invalidateQueries(['transports']); },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }) => transportService.update(id, data),
    onSuccess: () => { toast.success('Route mise à jour'); setEditRoute(null); setShowForm(false); queryClient.invalidateQueries(['transports']); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => transportService.delete(id),
    onSuccess: () => { toast.success('Route supprimée'); queryClient.invalidateQueries(['transports']); },
  });

  const assignMutation = useMutation({
    mutationFn: (d) => transportService.assignStudent(d),
    onSuccess: () => { toast.success('Élève assigné'); queryClient.invalidateQueries(['transports']); setAssignForm({ studentId: '' }); },
    onError: (e) => toast.error(e.response?.data?.message),
  });

  const removeMutation = useMutation({
    mutationFn: (id) => transportService.removeStudent(id),
    onSuccess: () => { toast.success('Élève retiré'); queryClient.invalidateQueries(['transports']); },
  });

  const resetForm = () => setForm({ routeName: '', vehicleNumber: '', driverName: '', driverPhone: '', capacity: 30, fee: 0, description: '' });

  const handleEdit = (route) => {
    setEditRoute(route);
    setForm({ routeName: route.routeName, vehicleNumber: route.vehicleNumber || '', driverName: route.driverName || '', driverPhone: route.driverPhone || '', capacity: route.capacity, fee: route.fee, description: route.description || '' });
    setShowForm(true);
  };

  const handleExportPdf = (id) => {
    transportService.exportPdf(id).then(blob => {
      const url = window.URL.createObjectURL(blob);
      window.open(url);
    }).catch(() => toast.error('Erreur export PDF'));
  };

  const routes = data?.data?.routes || [];

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title="Transport Scolaire" description="Gérez les lignes de bus"
        actions={<Button size="sm" onClick={() => { resetForm(); setEditRoute(null); setShowForm(true); }}><Plus className="h-4 w-4 mr-2" />Nouvelle ligne</Button>} />

      <SearchInput value={search} onChange={setSearch} placeholder="Rechercher une ligne..." className="max-w-md" />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {routes.map(route => (
          <Card key={route.id} className="hover:shadow-md transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg"><Bus className="h-6 w-6 text-blue-600" /></div>
                <div><h3 className="font-bold text-lg">{route.routeName}</h3><p className="text-sm text-gray-500">{route.vehicleNumber || 'Sans véhicule'}</p></div>
              </div>
              <Badge variant={route.isActive ? 'success' : 'danger'}>{route.isActive ? 'Actif' : 'Inactif'}</Badge>
            </div>
            <div className="space-y-2 text-sm text-gray-600 dark:text-gray-400 mb-4">
              <div className="flex items-center"><User className="h-4 w-4 mr-2" />{route.driverName || 'Chauffeur non assigné'}</div>
              <div className="flex items-center"><Phone className="h-4 w-4 mr-2" />{route.driverPhone || 'N/A'}</div>
              <div className="flex items-center"><Users className="h-4 w-4 mr-2" />{route._count?.students || 0} / {route.capacity} élèves</div>
              <div className="font-semibold text-blue-600">{formatCurrency(route.fee)} /élève</div>
            </div>
            <div className="flex space-x-2">
              <Button size="sm" variant="outline" onClick={() => setShowStudents(route)}><Users className="h-3 w-3 mr-1" />Élèves</Button>
              <Button size="sm" variant="outline" onClick={() => handleExportPdf(route.id)}><FileText className="h-3 w-3" /></Button>
              <Button size="sm" variant="ghost" onClick={() => handleEdit(route)}><Edit className="h-3 w-3" /></Button>
              <Button size="sm" variant="ghost" className="text-red-600" onClick={() => { if (confirm('Supprimer ?')) deleteMutation.mutate(route.id); }}><Trash2 className="h-3 w-3" /></Button>
            </div>
          </Card>
        ))}
        {routes.length === 0 && <div className="col-span-full text-center py-12 text-gray-500">Aucune ligne trouvée</div>}
      </div>

      {data?.data?.pagination && <Pagination currentPage={data.data.pagination.page} totalPages={data.data.pagination.pages} totalItems={data.data.pagination.total} itemsPerPage={data.data.pagination.limit} onPageChange={setPage} />}

      {/* Modal formulaire */}
      <Modal isOpen={showForm} onClose={() => setShowForm(false)} title={editRoute ? 'Modifier' : 'Nouvelle ligne'} size="md"
        footer={<><Button variant="secondary" onClick={() => setShowForm(false)}>Annuler</Button><Button onClick={() => { const data = { ...form, capacity: parseInt(form.capacity) || 30, fee: parseFloat(form.fee) || 0 }; editRoute ? updateMutation.mutate({ id: editRoute.id, data }) : createMutation.mutate(data); }}>{editRoute ? 'Mettre à jour' : 'Créer'}</Button></>}>
        <div className="grid grid-cols-2 gap-4">
          <div><label className="block text-sm font-medium mb-1">Nom ligne *</label><input value={form.routeName} onChange={e => setForm({...form, routeName: e.target.value})} className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" /></div>
          <div><label className="block text-sm font-medium mb-1">Véhicule</label><input value={form.vehicleNumber} onChange={e => setForm({...form, vehicleNumber: e.target.value})} className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" /></div>
          <div><label className="block text-sm font-medium mb-1">Chauffeur</label><input value={form.driverName} onChange={e => setForm({...form, driverName: e.target.value})} className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" /></div>
          <div><label className="block text-sm font-medium mb-1">Tél chauffeur</label><input value={form.driverPhone} onChange={e => setForm({...form, driverPhone: e.target.value})} className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" /></div>
          <div><label className="block text-sm font-medium mb-1">Capacité</label><input type="number" value={form.capacity} onChange={e => setForm({...form, capacity: parseInt(e.target.value) || 0})} className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" /></div>
          <div><label className="block text-sm font-medium mb-1">Tarif (MAD)</label><input type="number" value={form.fee} onChange={e => setForm({...form, fee: parseFloat(e.target.value) || 0})} className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" /></div>
          <div className="col-span-2"><label className="block text-sm font-medium mb-1">Description</label><textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} rows={2} className="w-full px-3 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" /></div>
        </div>
      </Modal>

      {/* Modal élèves */}
      <Modal isOpen={!!showStudents} onClose={() => setShowStudents(null)} title={`Élèves - ${showStudents?.routeName}`} size="lg" footer={<Button variant="secondary" onClick={() => setShowStudents(null)}>Fermer</Button>}>
        <div className="space-y-4">
          <div className="flex gap-2">
            <select value={assignForm.studentId} onChange={e => setAssignForm({ studentId: e.target.value })} className="flex-1 px-3 py-2 border rounded-lg dark:bg-gray-700">
              <option value="">Ajouter un élève...</option>
              {studentsData?.data?.students?.map(s => <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>)}
            </select>
            <Button size="sm" onClick={() => assignMutation.mutate({ transportId: showStudents.id, studentId: assignForm.studentId })} disabled={!assignForm.studentId}>Ajouter</Button>
          </div>
          <div className="divide-y">
            {showStudents?.students?.filter(s => s.isActive).map(ts => (
              <div key={ts.id} className="flex items-center justify-between py-2">
                <div><p className="font-medium">{ts.student?.firstName} {ts.student?.lastName}</p><p className="text-xs text-gray-500">{ts.student?.studentId}</p></div>
                <Button size="sm" variant="danger" onClick={() => removeMutation.mutate(ts.id)}><Trash2 className="h-3 w-3" /></Button>
              </div>
            ))}
          </div>
        </div>
      </Modal>
    </div>
  );
}