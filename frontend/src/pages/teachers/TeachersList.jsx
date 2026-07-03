import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Plus, Eye, Edit, Trash2 } from 'lucide-react';
import { teacherService } from '../../services/teacherService';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import DataTable from '../../components/common/DataTable';
import SearchInput from '../../components/common/SearchInput';
import Badge from '../../components/common/Badge';
import Modal from '../../components/common/Modal';
import Pagination from '../../components/common/Pagination';
import toast from 'react-hot-toast';

export default function TeachersList() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [deleteId, setDeleteId] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['teachers', page, search],
    queryFn: () => teacherService.getAll({ page, limit: 10, search }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => teacherService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['teachers']);
      toast.success('Enseignant supprimé avec succès');
      setDeleteId(null);
    },
    onError: () => toast.error('Erreur lors de la suppression'),
  });

  const columns = [
    {
      key: 'firstName',
      label: 'Enseignant',
      sortable: true,
      render: (row) => (
        <div className="flex items-center space-x-3">
          <div className="h-10 w-10 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
            <span className="text-green-600 dark:text-green-400 font-medium text-sm">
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
      key: 'specialty',
      label: 'Spécialité',
      render: (row) => row.specialty || 'Non spécifiée',
    },
    {
      key: 'phone',
      label: 'Téléphone',
      render: (row) => row.phone || 'N/A',
    },
    {
      key: 'classes',
      label: 'Classes',
      render: (row) => (
        <div className="flex flex-wrap gap-1">
          {row.classes?.length > 0 ? (
            row.classes.map(c => <Badge key={c.id} variant="info">{c.name}</Badge>)
          ) : (
            <span className="text-gray-400 text-sm">Aucune classe</span>
          )}
        </div>
      ),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex items-center space-x-2">
          <button onClick={(e) => { e.stopPropagation(); navigate(`/teachers/${row.id}`); }} className="p-1 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"><Eye className="h-4 w-4" /></button>
          <button onClick={(e) => { e.stopPropagation(); navigate(`/teachers/${row.id}/edit`); }} className="p-1 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded"><Edit className="h-4 w-4" /></button>
          <button onClick={(e) => { e.stopPropagation(); setDeleteId(row.id); }} className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"><Trash2 className="h-4 w-4" /></button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Gestion des Enseignants"
        description="Gérez tous les enseignants de l'établissement"
        actions={
          <Button size="sm" onClick={() => navigate('/teachers/new')}>
            <Plus className="h-4 w-4 mr-2" /> Nouvel enseignant
          </Button>
        }
      />

      <SearchInput value={search} onChange={setSearch} placeholder="Rechercher un enseignant..." />

      <DataTable
        columns={columns}
        data={data?.data?.teachers || []}
        loading={isLoading}
        onRowClick={(row) => navigate(`/teachers/${row.id}`)}
        emptyMessage="Aucun enseignant trouvé"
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
          Êtes-vous sûr de vouloir supprimer cet enseignant ? Ses classes seront détachées.
        </p>
      </Modal>
    </div>
  );
}