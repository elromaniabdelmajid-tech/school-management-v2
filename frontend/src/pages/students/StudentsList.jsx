import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Plus, Download, Upload, FileText, Trash2, Edit, Eye } from 'lucide-react';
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

export default function StudentsList() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [deleteId, setDeleteId] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['students', page, search],
    queryFn: () => studentService.getAll({ page, limit: 10, search }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => studentService.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries(['students']);
      toast.success('Élève supprimé avec succès');
      setDeleteId(null);
    },
    onError: () => toast.error('Erreur lors de la suppression'),
  });

  const handleExportExcel = async () => {
    try {
      const blob = await studentService.exportExcel();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'eleves.xlsx');
      document.body.appendChild(link);
      link.click();
      link.remove();
      toast.success('Export Excel réussi');
    } catch (error) {
      toast.error('Erreur lors de l\'export');
    }
  };

  const columns = [
    {
      key: 'studentId',
      label: 'ID',
      sortable: true,
    },
    {
      key: 'firstName',
      label: 'Élève',
      sortable: true,
      render: (row) => (
        <div className="flex items-center space-x-3">
          <div className="h-10 w-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center overflow-hidden">
            {row.photo ? (
              <img src={row.photo} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="text-blue-600 dark:text-blue-400 font-medium text-sm">
                {row.firstName?.charAt(0)}{row.lastName?.charAt(0)}
              </span>
            )}
          </div>
          <div>
            <p className="font-medium text-gray-900 dark:text-white">
              {row.firstName} {row.lastName}
            </p>
            <p className="text-xs text-gray-500">{row.phone || 'Pas de téléphone'}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'class',
      label: 'Classe',
      render: (row) => (
        <Badge variant="info">{row.class?.name || 'Non assigné'}</Badge>
      ),
    },
    {
      key: 'gender',
      label: 'Genre',
      render: (row) => (
        <span>{row.gender === 'MALE' ? '👦' : row.gender === 'FEMALE' ? '👧' : '👤'}</span>
      ),
    },
    {
      key: 'dateOfBirth',
      label: 'Date de naissance',
      render: (row) => formatDate(row.dateOfBirth),
    },
    {
      key: 'actions',
      label: 'Actions',
      render: (row) => (
        <div className="flex items-center space-x-2">
          <button onClick={(e) => { e.stopPropagation(); navigate(`/students/${row.id}`); }} className="p-1 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded"><Eye className="h-4 w-4" /></button>
          <button onClick={(e) => { e.stopPropagation(); navigate(`/students/${row.id}/edit`); }} className="p-1 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded"><Edit className="h-4 w-4" /></button>
          <button onClick={(e) => { e.stopPropagation(); handleGenerateCard(row.id); }} className="p-1 text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-900/20 rounded"><FileText className="h-4 w-4" /></button>
          <button onClick={(e) => { e.stopPropagation(); setDeleteId(row.id); }} className="p-1 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded"><Trash2 className="h-4 w-4" /></button>
        </div>
      ),
    },
  ];

  const handleGenerateCard = async (id) => {
    try {
      const blob = await studentService.generateCard(id);
      const url = window.URL.createObjectURL(blob);
      window.open(url);
    } catch (error) {
      toast.error('Erreur lors de la génération de la carte');
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Gestion des Élèves"
        description="Gérez tous les élèves de l'établissement"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={handleExportExcel}>
              <Download className="h-4 w-4 mr-2" /> Export Excel
            </Button>
            <Button variant="outline" size="sm">
              <Upload className="h-4 w-4 mr-2" /> Import Excel
            </Button>
            <Button size="sm" onClick={() => navigate('/students/new')}>
              <Plus className="h-4 w-4 mr-2" /> Nouvel élève
            </Button>
          </>
        }
      />

      <div className="flex flex-col sm:flex-row gap-4">
        <SearchInput value={search} onChange={setSearch} placeholder="Rechercher un élève..." className="flex-1" />
      </div>

      <DataTable
        columns={columns}
        data={data?.data?.students || []}
        loading={isLoading}
        onRowClick={(row) => navigate(`/students/${row.id}`)}
        emptyMessage="Aucun élève trouvé"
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
          Êtes-vous sûr de vouloir supprimer cet élève ? Cette action est irréversible.
        </p>
      </Modal>
    </div>
  );
}