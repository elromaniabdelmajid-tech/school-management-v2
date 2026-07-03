import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { ArrowLeft, Save } from 'lucide-react';
import { classService } from '../../services/classService';
import { teacherService } from '../../services/teacherService';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import toast from 'react-hot-toast';

export default function ClassForm() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();

  const { data: classData } = useQuery({
    queryKey: ['class', id],
    queryFn: () => classService.getById(id),
    enabled: isEdit,
  });

  const { data: teachersData } = useQuery({
    queryKey: ['teachers-all'],
    queryFn: () => teacherService.getAll({ limit: 100 }),
  });

  useEffect(() => {
    if (classData?.data) {
      const c = classData.data;
      reset({
        name: c.name, level: c.level, section: c.section || '',
        capacity: c.capacity, roomNumber: c.roomNumber || '',
        academicYear: c.academicYear, teacherId: c.teacherId || '',
      });
    }
  }, [classData, reset]);

  const createMutation = useMutation({
    mutationFn: (data) => classService.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries(['classes']);
      toast.success('Classe créée');
      navigate('/classes');
    },
    onError: (error) => toast.error(error.response?.data?.message || 'Erreur'),
  });

  const updateMutation = useMutation({
    mutationFn: (data) => classService.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['classes']);
      toast.success('Classe mise à jour');
      navigate('/classes');
    },
    onError: (error) => toast.error(error.response?.data?.message || 'Erreur'),
  });

  const onSubmit = (data) => {
  const formData = {
    ...data,
    capacity: parseInt(data.capacity) || 30,
  };
  isEdit ? updateMutation.mutate(formData) : createMutation.mutate(formData);
};

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title={isEdit ? 'Modifier la classe' : 'Nouvelle classe'}
        actions={
          <Button variant="secondary" size="sm" onClick={() => navigate('/classes')}>
            <ArrowLeft className="h-4 w-4 mr-2" /> Retour
          </Button>
        }
      />

      <form onSubmit={handleSubmit(onSubmit)}>
        <Card>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium mb-2">Nom *</label>
              <input {...register('name', { required: true })} placeholder="6ème A"
                className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Niveau *</label>
              <select {...register('level', { required: true })}
  className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600">
  <option value="">Sélectionner</option>
  <option value="Préscolaire">Préscolaire</option>
  <option value="Primaire">Primaire</option>
  <option value="Collège">Collège</option>
  <option value="Lycée">Lycée</option>
  <option value="Supérieur">Supérieur</option>
</select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Section</label>
              <input {...register('section')} placeholder="A, B, C..."
                className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Capacité</label>
              <input type="number" {...register('capacity')} defaultValue={30}
                className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Salle</label>
              <input {...register('roomNumber')} placeholder="A101"
                className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Année scolaire</label>
              <select {...register('academicYear')}
                className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600">
                <option value="2024-2025">2024-2025</option>
                <option value="2025-2026">2025-2026</option>
                <option value="2026-2027">2026-2027</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium mb-2">Enseignant principal</label>
              <select {...register('teacherId')}
                className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600">
                <option value="">Non assigné</option>
                {teachersData?.data?.teachers?.map(t => (
                  <option key={t.id} value={t.id}>{t.firstName} {t.lastName}</option>
                ))}
              </select>
            </div>
          </div>
          <div className="mt-6 pt-6 border-t flex justify-end space-x-3">
            <Button type="button" variant="secondary" onClick={() => navigate('/classes')}>Annuler</Button>
            <Button type="submit" loading={isSubmitting}>
              <Save className="h-4 w-4 mr-2" />{isEdit ? 'Mettre à jour' : 'Créer'}
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}