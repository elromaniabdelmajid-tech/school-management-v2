import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Plus, Eye, Edit, Trash2, Users } from 'lucide-react';
import { classService } from '../../services/classService';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import DataTable from '../../components/common/DataTable';
import SearchInput from '../../components/common/SearchInput';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import toast from 'react-hot-toast';

export default function ClassesList() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [deleteId, setDeleteId] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['classes', page, search],
    queryFn: () => classService.getAll({ page, limit: 10, search }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => classService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['classes']);
      toast.success('Classe supprimée');
      setDeleteId(null);
    },
    onError: () => toast.error('Erreur lors de la suppression'),
  });

  const columns = [
    {
      key: 'name',
      label: 'Classe',
      sortable: true,
      render: (row) => (
        <div>
          <p className="font-medium text-gray-900 dark:text-white">{row.name}</p>
          <p className="text-xs text-gray-500">{row.section || 'Section standard'}</p>
        </div>
      ),
    },
    {
      key: 'level',
      label: 'Niveau',
      sortable: true,
      render: (row) => <Badge variant="info">{row.level}</Badge>,
    },
    {
      key: 'teacher',
      label: 'Enseignant principal',
      render: (row) => row.teacher ? `${row.teacher.firstName} ${row.teacher.lastName}` : 'Non assigné',
    },
    {
      key: '_count',
      label: 'Élèves',
      render: (row) => (
        <span className="inline-flex items-center">
          <Users className="h-4 w-4 mr-1 text-gray-400" />
          {row._count?.students || 0} / {row.capacity}
        </span>
      ),
    },
    {
      key: 'roomNumber',
      label: 'Salle',
      render: (row) => row.roomNumber || 'N/A',
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex items-center space-x-2">
          <button onClick={(e) => { e.stopPropagation(); navigate(`/classes/${row.id}`); }} className="p-1 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"><Eye className="h-4 w-4" /></button>
          <button onClick={(e) => { e.stopPropagation(); navigate(`/classes/${row.id}/edit`); }} className="p-1 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded"><Edit className="h-4 w-4" /></button>
          <button onClick={(e) => { e.stopPropagation(); setDeleteId(row.id); }} className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"><Trash2 className="h-4 w-4" /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Gestion des Classes"
        description="Gérez toutes les classes de l'établissement"
        actions={
          <Button size="sm" onClick={() => navigate('/classes/new')}>
            <Plus className="h-4 w-4 mr-2" /> Nouvelle classe
          </Button>
        }
      />

      <SearchInput value={search} onChange={setSearch} placeholder="Rechercher une classe..." />

      <DataTable
        columns={columns}
        data={data?.data?.classes || []}
        loading={isLoading}
        onRowClick={(row) => navigate(`/classes/${row.id}`)}
        emptyMessage="Aucune classe trouvée"
      />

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
        isOpen={!!deleteId}
        onClose={() => setDeleteId(null)}
        title="Confirmer la suppression"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteId(null)}>Annuler</Button>
            <Button variant="danger" loading={deleteMutation.isLoading} onClick={() => deleteMutation.mutate(deleteId)}>Supprimer</Button>
          </>
        }
      >
        <p>Êtes-vous sûr de vouloir supprimer cette classe ? Les élèves seront détachés.</p>
      </Modal>
    </div>
  );
}