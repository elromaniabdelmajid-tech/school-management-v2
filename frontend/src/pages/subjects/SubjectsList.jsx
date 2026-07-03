import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Plus, Eye, Edit, Trash2, BookOpen, Clock } from 'lucide-react';
import { subjectService } from '../../services/subjectService';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import DataTable from '../../components/common/DataTable';
import SearchInput from '../../components/common/SearchInput';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import toast from 'react-hot-toast';

export default function SubjectsList() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [deleteId, setDeleteId] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['subjects', page, search],
    queryFn: () => subjectService.getAll({ page, limit: 50, search }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => subjectService.delete(id),
    onSuccess: () => { queryClient.invalidateQueries(['subjects']); toast.success('Matière supprimée'); setDeleteId(null); },
    onError: () => toast.error('Erreur'),
  });

  const columns = [
    {
      key: 'name', label: 'Matière', sortable: true,
      render: (row) => (
        <div className="flex items-center space-x-3">
          <div className="h-8 w-8 rounded-lg flex items-center justify-center" style={{ backgroundColor: row.color || '#3b82f6' }}>
            <BookOpen className="h-4 w-4 text-white" />
          </div>
          <div>
            <p className="font-medium">{row.name}</p>
            <p className="text-xs text-gray-500">{row.code}</p>
          </div>
        </div>
      ),
    },
    { key: 'class', label: 'Classe', render: (row) => <Badge variant="info">{row.class?.name}</Badge> },
    { key: 'coefficient', label: 'Coef', render: (row) => row.coefficient },
    { key: 'hoursPerWeek', label: 'Heures/sem', render: (row) => <span className="inline-flex items-center"><Clock className="h-3 w-3 mr-1" />{row.hoursPerWeek}h</span> },
    { key: 'teacher', label: 'Enseignant', render: (row) => row.teacher ? `${row.teacher.firstName} ${row.teacher.lastName}` : 'Non assigné' },
    {
      key: 'actions', label: 'Actions',
      render: (row) => (
        <div className="flex space-x-2">
          <button onClick={(e) => { e.stopPropagation(); navigate(`/subjects/${row.id}`); }} className="p-1 text-blue-600 hover:bg-blue-50 rounded"><Eye className="h-4 w-4" /></button>
          <button onClick={(e) => { e.stopPropagation(); navigate(`/subjects/${row.id}/edit`); }} className="p-1 text-green-600 hover:bg-green-50 rounded"><Edit className="h-4 w-4" /></button>
          <button onClick={(e) => { e.stopPropagation(); setDeleteId(row.id); }} className="p-1 text-red-600 hover:bg-red-50 rounded"><Trash2 className="h-4 w-4" /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title="Gestion des Matières" actions={<Button size="sm" onClick={() => navigate('/subjects/new')}><Plus className="h-4 w-4 mr-2" />Nouvelle matière</Button>} />
      <SearchInput value={search} onChange={setSearch} placeholder="Rechercher une matière..." />
      <DataTable columns={columns} data={data?.data?.subjects || []} loading={isLoading} onRowClick={(row) => navigate(`/subjects/${row.id}`)} emptyMessage="Aucune matière" />
      {data?.data?.pagination && <Pagination currentPage={data.data.pagination.page} totalPages={data.data.pagination.pages} totalItems={data.data.pagination.total} itemsPerPage={data.data.pagination.limit} onPageChange={setPage} />}
      <Modal isOpen={!!deleteId} onClose={() => setDeleteId(null)} title="Confirmer" footer={<><Button variant="secondary" onClick={() => setDeleteId(null)}>Annuler</Button><Button variant="danger" onClick={() => deleteMutation.mutate(deleteId)}>Supprimer</Button></>}>
        <p>Supprimer cette matière ?</p>
      </Modal>
    </div>
  );
}