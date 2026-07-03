import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Plus, Eye, Edit, Trash2, Users } from 'lucide-react';
import { parentService } from '../../services/parentService';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import DataTable from '../../components/common/DataTable';
import SearchInput from '../../components/common/SearchInput';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import toast from 'react-hot-toast';

export default function ParentsList() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [deleteId, setDeleteId] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['parents', page, search],
    queryFn: () => parentService.getAll({ page, limit: 10, search }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => parentService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['parents']);
      toast.success('Parent supprimé avec succès');
      setDeleteId(null);
    },
    onError: () => toast.error('Erreur lors de la suppression'),
  });

  const columns = [
    {
      key: 'firstName',
      label: 'Parent',
      sortable: true,
      render: (row) => (
        <div className="flex items-center space-x-3">
          <div className="h-10 w-10 rounded-full bg-purple-100 dark:bg-purple-900/30 flex items-center justify-center">
            <span className="text-purple-600 dark:text-purple-400 font-medium text-sm">
              {row.firstName?.charAt(0)}{row.lastName?.charAt(0)}
            </span>
          </div>
          <div>
            <p className="font-medium text-gray-900 dark:text-white">
              {row.firstName} {row.lastName}
            </p>
            <p className="text-xs text-gray-500">{row.user?.email || 'Pas d\'email'}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'phone',
      label: 'Téléphone',
      render: (row) => row.phone || 'N/A',
    },
    {
      key: 'profession',
      label: 'Profession',
      render: (row) => row.profession || 'Non spécifiée',
    },
    {
      key: 'students',
      label: 'Enfants',
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          {row.students?.length > 0 ? (
            row.students.map(s => <Badge key={s.id} variant="purple">{s.firstName} {s.lastName}</Badge>)
          ) : (
            <span className="text-gray-400 text-sm">Aucun enfant</span>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex items-center space-x-2">
          <button onClick={(e) => { e.stopPropagation(); navigate(`/parents/${row.id}`); }} className="p-1 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"><Eye className="h-4 w-4" /></button>
          <button onClick={(e) => { e.stopPropagation(); navigate(`/parents/${row.id}/edit`); }} className="p-1 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded"><Edit className="h-4 w-4" /></button>
          <button onClick={(e) => { e.stopPropagation(); setDeleteId(row.id); }} className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"><Trash2 className="h-4 w-4" /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Gestion des Parents"
        description="Gérez tous les parents d'élèves"
        actions={
          <Button size="sm" onClick={() => navigate('/parents/new')}>
            <Plus className="h-4 w-4 mr-2" /> Nouveau parent
          </Button>
        }
      />

      <SearchInput value={search} onChange={setSearch} placeholder="Rechercher un parent..." />

      <DataTable
        columns={columns}
        data={data?.data?.parents || []}
        loading={isLoading}
        onRowClick={(row) => navigate(`/parents/${row.id}`)}
        emptyMessage="Aucun parent trouvé"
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
        <p className="text-gray-600 dark:text-gray-400">
          Êtes-vous sûr de vouloir supprimer ce parent ? Ses enfants seront détachés.
        </p>
      </Modal>
    </div>
  );
}