import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Plus, Check, X, Clock, UserPlus } from 'lucide-react';
import { enrollmentService } from '../../services/enrollmentService';
import { studentService } from '../../services/studentService';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import DataTable from '../../components/common/DataTable';
import SearchInput from '../../components/common/SearchInput';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import toast from 'react-hot-toast';
import { formatDate } from '../../utils/helpers';

const statusConfig = {
  PENDING: { label: 'En attente', variant: 'warning' },
  ACTIVE: { label: 'Actif', variant: 'info' },
  COMPLETED: { label: 'Terminé', variant: 'success' },
  CANCELLED: { label: 'Annulé', variant: 'danger' },
};

export default function EnrollmentsList() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState('');
  const [academicYear, setAcademicYear] = useState('2025-2026');

  const { data, isLoading } = useQuery({
    queryKey: ['enrollments', page, search, statusFilter],
    queryFn: () => enrollmentService.getAll({ page, limit: 10, search, status: statusFilter }),
  });

  const { data: studentsData } = useQuery({
    queryKey: ['students-all'],
    queryFn: () => studentService.getAll({ limit: 200 }),
  });

  const createMutation = useMutation({
    mutationFn: (d) => enrollmentService.create(d),
    onSuccess: () => { queryClient.invalidateQueries(['enrollments']); toast.success('Inscription créée'); setShowModal(false); setSelectedStudent(''); },
    onError: (e) => toast.error(e.response?.data?.message || 'Erreur'),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }) => enrollmentService.updateStatus(id, status),
    onSuccess: () => { queryClient.invalidateQueries(['enrollments']); toast.success('Statut mis à jour'); },
  });

  const columns = [
    {
      key: 'student', label: 'Élève',
      render: (row) => (
        <div className="flex items-center space-x-3">
          <div className="h-10 w-10 rounded-full bg-blue-100 flex items-center justify-center">
            <span className="text-blue-600 font-medium text-sm">{row.student?.firstName?.[0]}{row.student?.lastName?.[0]}</span>
          </div>
          <div>
            <p className="font-medium">{row.student?.firstName} {row.student?.lastName}</p>
            <p className="text-xs text-gray-500">{row.student?.studentId}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'academicYear', label: 'Année',
      render: (row) => <Badge variant="purple">{row.academicYear}</Badge>,
    },
    {
      key: 'class', label: 'Classe',
      render: (row) => row.student?.class?.name || 'Non assignée',
    },
    {
      key: 'status', label: 'Statut',
      render: (row) => (
        <select
          value={row.status}
          onChange={(e) => updateStatusMutation.mutate({ id: row.id, status: e.target.value })}
          className={`text-xs font-medium rounded-full px-3 py-1 border-0 ${
            row.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
            row.status === 'ACTIVE' ? 'bg-blue-100 text-blue-800' :
            row.status === 'COMPLETED' ? 'bg-green-100 text-green-800' :
            'bg-red-100 text-red-800'
          }`}
        >
          <option value="PENDING">En attente</option>
          <option value="ACTIVE">Actif</option>
          <option value="COMPLETED">Terminé</option>
          <option value="CANCELLED">Annulé</option>
        </select>
      ),
    },
    {
      key: 'enrollmentDate', label: 'Date inscription', sortable: true,
      render: (row) => formatDate(row.enrollmentDate),
    },
  ];

  const stats = data?.data?.stats || { total: 0, pending: 0, active: 0, completed: 0, cancelled: 0 };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Inscriptions"
        description="Gérez les inscriptions des élèves"
        actions={
          <Button size="sm" onClick={() => setShowModal(true)}>
            <UserPlus className="h-4 w-4 mr-2" /> Nouvelle inscription
          </Button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
        <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm p-4 text-center">
          <p className="text-2xl font-bold">{stats.total}</p><p className="text-xs text-gray-500">Total</p>
        </div>
        <div className="bg-yellow-50 dark:bg-yellow-900/20 rounded-xl shadow-sm p-4 text-center">
          <p className="text-2xl font-bold text-yellow-700">{stats.pending}</p><p className="text-xs text-yellow-600">En attente</p>
        </div>
        <div className="bg-blue-50 dark:bg-blue-900/20 rounded-xl shadow-sm p-4 text-center">
          <p className="text-2xl font-bold text-blue-700">{stats.active}</p><p className="text-xs text-blue-600">Actifs</p>
        </div>
        <div className="bg-green-50 dark:bg-green-900/20 rounded-xl shadow-sm p-4 text-center">
          <p className="text-2xl font-bold text-green-700">{stats.completed}</p><p className="text-xs text-green-600">Terminés</p>
        </div>
        <div className="bg-red-50 dark:bg-red-900/20 rounded-xl shadow-sm p-4 text-center">
          <p className="text-2xl font-bold text-red-700">{stats.cancelled}</p><p className="text-xs text-red-600">Annulés</p>
        </div>
      </div>

      <div className="flex gap-4">
        <SearchInput value={search} onChange={setSearch} placeholder="Rechercher un élève..." className="flex-1" />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600 text-sm">
          <option value="">Tous les statuts</option>
          <option value="PENDING">En attente</option>
          <option value="ACTIVE">Actif</option>
          <option value="COMPLETED">Terminé</option>
          <option value="CANCELLED">Annulé</option>
        </select>
      </div>

      <DataTable columns={columns} data={data?.data?.enrollments || []} loading={isLoading} emptyMessage="Aucune inscription" />

      {data?.data?.pagination && (
        <Pagination
          currentPage={data.data.pagination.page}
          totalPages={data.data.pagination.pages}
          totalItems={data.data.pagination.total}
          itemsPerPage={data.data.pagination.limit}
          onPageChange={setPage}
        />
      )}

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title="Nouvelle inscription"
        footer={
          <>
            <Button variant="secondary" onClick={() => setShowModal(false)}>Annuler</Button>
            <Button loading={createMutation.isLoading} onClick={() => createMutation.mutate({ studentId: selectedStudent, academicYear })}>Inscrire</Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-2">Élève *</label>
            <select value={selectedStudent} onChange={(e) => setSelectedStudent(e.target.value)}
              className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600">
              <option value="">Sélectionner un élève</option>
              {studentsData?.data?.students?.map(s => (
                <option key={s.id} value={s.id}>{s.firstName} {s.lastName} ({s.studentId})</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-2">Année scolaire</label>
            <select value={academicYear} onChange={(e) => setAcademicYear(e.target.value)}
              className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600">
              <option value="2024-2025">2024-2025</option>
              <option value="2025-2026">2025-2026</option>
              <option value="2026-2027">2026-2027</option>
            </select>
          </div>
        </div>
      </Modal>
    </div>
  );
}