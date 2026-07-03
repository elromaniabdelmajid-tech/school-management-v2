import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Check, DollarSign, Clock, TrendingUp, Mail } from 'lucide-react';
import { paymentService } from '../../services/paymentService';
import { notificationService } from '../../services/notificationService';
import { studentService } from '../../services/studentService';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import DataTable from '../../components/common/DataTable';
import SearchInput from '../../components/common/SearchInput';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import toast from 'react-hot-toast';
import { formatDate, formatCurrency } from '../../utils/helpers';
import { MessageCircle } from 'lucide-react';


const typeLabels = {
  TUITION: 'Scolarité',
  TRANSPORT: 'Transport',
  CANTINE: 'Cantine',
  OTHER: 'Autre'
};

export default function PaymentsList() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ studentId: '', amount: '', type: 'TUITION', dueDate: '', description: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['payments', page, search, typeFilter, statusFilter],
    queryFn: () => paymentService.getAll({ page, limit: 10, search, type: typeFilter, status: statusFilter }),
  });

  const { data: studentsData } = useQuery({
    queryKey: ['students-all'],
    queryFn: () => studentService.getAll({ limit: 200 }),
  });

  const createMutation = useMutation({
    mutationFn: (d) => paymentService.create(d),
    onSuccess: () => { queryClient.invalidateQueries(['payments']); toast.success('Paiement créé'); setShowModal(false); setForm({ studentId: '', amount: '', type: 'TUITION', dueDate: '', description: '' }); },
    onError: (e) => toast.error(e.response?.data?.message || 'Erreur'),
  });

  const markPaidMutation = useMutation({
    mutationFn: (id) => paymentService.markAsPaid(id),
    onSuccess: () => { queryClient.invalidateQueries(['payments']); toast.success('Marqué comme payé'); },
  });

  const sendReminder = async (paymentId) => {
    try {
      await notificationService.sendPaymentReminder(paymentId);
      toast.success('Rappel envoyé au parent !');
    } catch (e) {
      toast.error(e.response?.data?.message || 'Erreur');
    }
  };

  const stats = data?.data?.stats || { totalAmount: 0, paid: 0, pending: 0, countByStatus: {} };

  const columns = [
    {
      key: 'student', label: 'Élève',
      render: (row) => (
        <div className="flex items-center space-x-3">
          <div className="h-10 w-10 rounded-full bg-gray-100 flex items-center justify-center">
            <span className="text-gray-600 font-medium text-sm">{row.student?.firstName?.[0]}{row.student?.lastName?.[0]}</span>
          </div>
          <div>
            <p className="font-medium">{row.student?.firstName} {row.student?.lastName}</p>
            <p className="text-xs text-gray-500">{row.student?.studentId} - {row.student?.class?.name}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'type', label: 'Type',
      render: (row) => (
        <Badge variant={row.type === 'TUITION' ? 'info' : row.type === 'TRANSPORT' ? 'warning' : 'default'}>
          {typeLabels[row.type] || row.type}
        </Badge>
      ),
    },
    {
      key: 'amount', label: 'Montant', sortable: true,
      render: (row) => <span className="font-semibold">{formatCurrency(row.amount)}</span>,
    },
    {
      key: 'status', label: 'Statut',
      render: (row) => (
        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
          row.status === 'PAID' ? 'bg-green-100 text-green-800' :
          row.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
          'bg-red-100 text-red-800'
        }`}>
          {row.status === 'PAID' ? '✅ Payé' : row.status === 'PENDING' ? '⏳ En attente' : '❌ Annulé'}
        </span>
      ),
    },
    {
      key: 'dueDate', label: 'Échéance',
      render: (row) => row.dueDate ? formatDate(row.dueDate) : 'N/A',
    },
    {
      key: 'actions', label: 'Actions',
      render: (row) => (
        <div className="flex space-x-2">
          {row.status === 'PENDING' && (
            <>
              <Button size="sm" variant="success" onClick={(e) => { e.stopPropagation(); markPaidMutation.mutate(row.id); }}>
                <Check className="h-3 w-3 mr-1" /> Payer
              </Button>
              <Button size="sm" variant="warning" onClick={(e) => { e.stopPropagation(); sendReminder(row.id); }}>
                <Mail className="h-3 w-3 mr-1" /> Rappel
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];
  
  // Fonction :
const sendWhatsappReminder = async (paymentId) => {
  try {
    await notificationService.sendWhatsappReminder(paymentId);
    toast.success('WhatsApp envoyé !');
  } catch (e) {
    toast.error('Erreur WhatsApp');
  }
};

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title="Gestion des Paiements" description="Suivez tous les paiements"
        actions={<Button size="sm" onClick={() => setShowModal(true)}><Plus className="h-4 w-4 mr-2" />Nouveau paiement</Button>} />
		// Bouton :
<Button size="sm" variant="success" onClick={(e) => { e.stopPropagation(); sendWhatsappReminder(row.id); }}>
  <MessageCircle className="h-3 w-3 mr-1" /> WhatsApp
</Button>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-blue-100 rounded-lg"><DollarSign className="h-5 w-5 text-blue-600" /></div>
            <div><p className="text-sm text-gray-500">Total</p><p className="text-xl font-bold">{formatCurrency(stats.totalAmount)}</p></div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-green-100 rounded-lg"><Check className="h-5 w-5 text-green-600" /></div>
            <div><p className="text-sm text-gray-500">Payé</p><p className="text-xl font-bold">{formatCurrency(stats.paid)}</p></div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-yellow-100 rounded-lg"><Clock className="h-5 w-5 text-yellow-600" /></div>
            <div><p className="text-sm text-gray-500">En attente</p><p className="text-xl font-bold">{formatCurrency(stats.pending)}</p></div>
          </div>
        </div>
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-4">
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-purple-100 rounded-lg"><TrendingUp className="h-5 w-5 text-purple-600" /></div>
            <div><p className="text-sm text-gray-500">Nb paiements</p><p className="text-xl font-bold">{stats.countByStatus?.paid || 0}</p></div>
          </div>
        </div>
      </div>

      <div className="flex gap-4">
        <SearchInput value={search} onChange={setSearch} placeholder="Rechercher..." className="flex-1" />
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)} className="px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 text-sm">
          <option value="">Tous types</option><option value="TUITION">Scolarité</option><option value="TRANSPORT">Transport</option><option value="CANTINE">Cantine</option><option value="OTHER">Autre</option>
        </select>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 text-sm">
          <option value="">Tous statuts</option><option value="PAID">Payé</option><option value="PENDING">En attente</option><option value="CANCELLED">Annulé</option>
        </select>
      </div>

      <DataTable columns={columns} data={data?.data?.payments || []} loading={isLoading} emptyMessage="Aucun paiement" />

      {data?.data?.pagination && <Pagination currentPage={data.data.pagination.page} totalPages={data.data.pagination.pages} totalItems={data.data.pagination.total} itemsPerPage={data.data.pagination.limit} onPageChange={setPage} />}

      <Modal isOpen={showModal} onClose={() => setShowModal(false)} title="Nouveau paiement"
        footer={<><Button variant="secondary" onClick={() => setShowModal(false)}>Annuler</Button><Button loading={createMutation.isLoading} onClick={() => createMutation.mutate(form)}>Créer</Button></>}>
        <div className="space-y-4">
          <div><label className="block text-sm font-medium mb-2">Élève *</label><select value={form.studentId} onChange={e => setForm({...form, studentId: e.target.value})} className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700"><option value="">Sélectionner</option>{studentsData?.data?.students?.map(s => <option key={s.id} value={s.id}>{s.firstName} {s.lastName}</option>)}</select></div>
          <div className="grid grid-cols-2 gap-4">
            <div><label className="block text-sm font-medium mb-2">Montant *</label><input type="number" value={form.amount} onChange={e => setForm({...form, amount: e.target.value})} className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700" /></div>
            <div><label className="block text-sm font-medium mb-2">Type</label><select value={form.type} onChange={e => setForm({...form, type: e.target.value})} className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700"><option value="TUITION">Scolarité</option><option value="TRANSPORT">Transport</option><option value="CANTINE">Cantine</option><option value="OTHER">Autre</option></select></div>
          </div>
          <div><label className="block text-sm font-medium mb-2">Date d'échéance</label><input type="date" value={form.dueDate} onChange={e => setForm({...form, dueDate: e.target.value})} className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700" /></div>
          <div><label className="block text-sm font-medium mb-2">Description</label><input value={form.description} onChange={e => setForm({...form, description: e.target.value})} className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700" /></div>
        </div>
      </Modal>
    </div>
  );
}