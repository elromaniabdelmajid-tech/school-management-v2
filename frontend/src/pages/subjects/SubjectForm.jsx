import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { ArrowLeft, Save } from 'lucide-react';
import { subjectService } from '../../services/subjectService';
import { classService } from '../../services/classService';
import { teacherService } from '../../services/teacherService';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import toast from 'react-hot-toast';

export default function SubjectForm() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset, formState: { isSubmitting } } = useForm();

  const { data: subjectData } = useQuery({ queryKey: ['subject', id], queryFn: () => subjectService.getById(id), enabled: isEdit });
  const { data: classesData } = useQuery({ queryKey: ['classes-all'], queryFn: () => classService.getAll({ limit: 100 }) });
  const { data: teachersData } = useQuery({ queryKey: ['teachers-all'], queryFn: () => teacherService.getAll({ limit: 100 }) });

  useEffect(() => {
    if (subjectData?.data) {
      const s = subjectData.data;
      reset({ name: s.name, code: s.code, description: s.description || '', coefficient: s.coefficient, hoursPerWeek: s.hoursPerWeek, color: s.color, classId: s.classId, teacherId: s.teacherId || '' });
    }
  }, [subjectData, reset]);

  const createMutation = useMutation({ mutationFn: (d) => subjectService.create(d), onSuccess: () => { queryClient.invalidateQueries(['subjects']); toast.success('Matière créée'); navigate('/subjects'); }, onError: (e) => toast.error(e.response?.data?.message) });
  const updateMutation = useMutation({ mutationFn: (d) => subjectService.update(id, d), onSuccess: () => { queryClient.invalidateQueries(['subjects']); toast.success('Mise à jour OK'); navigate('/subjects'); }, onError: (e) => toast.error(e.response?.data?.message) });

  const onSubmit = (d) => isEdit ? updateMutation.mutate(d) : createMutation.mutate(d);

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader title={isEdit ? 'Modifier matière' : 'Nouvelle matière'} actions={<Button variant="secondary" size="sm" onClick={() => navigate('/subjects')}><ArrowLeft className="h-4 w-4 mr-2" />Retour</Button>} />
      <form onSubmit={handleSubmit(onSubmit)}>
        <Card>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div><label className="block text-sm font-medium mb-2">Nom *</label><input {...register('name', { required: true })} className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" /></div>
            <div><label className="block text-sm font-medium mb-2">Code *</label><input {...register('code', { required: true })} placeholder="MATH101" className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" /></div>
           <div><label className="block text-sm font-medium mb-2">Coefficient</label><input type="number" {...register('coefficient', { valueAsNumber: true })} defaultValue={1} className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" /></div>
<div><label className="block text-sm font-medium mb-2">Heures/semaine</label><input type="number" {...register('hoursPerWeek', { valueAsNumber: true })} defaultValue={2} className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" /></div>
            <div><label className="block text-sm font-medium mb-2">Couleur</label><input type="color" {...register('color')} defaultValue="#3b82f6" className="w-full h-10 px-2 py-1 border rounded-lg dark:bg-gray-700 dark:border-gray-600" /></div>
            <div><label className="block text-sm font-medium mb-2">Classe *</label><select {...register('classId', { required: true })} className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"><option value="">Sélectionner</option>{classesData?.data?.classes?.map(c => <option key={c.id} value={c.id}>{c.name} - {c.level}</option>)}</select></div>
            <div className="md:col-span-2"><label className="block text-sm font-medium mb-2">Enseignant</label><select {...register('teacherId')} className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600"><option value="">Non assigné</option>{teachersData?.data?.teachers?.map(t => <option key={t.id} value={t.id}>{t.firstName} {t.lastName}</option>)}</select></div>
            <div className="md:col-span-2"><label className="block text-sm font-medium mb-2">Description</label><textarea {...register('description')} rows={3} className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" /></div>
          </div>
          <div className="mt-6 pt-6 border-t flex justify-end space-x-3">
            <Button type="button" variant="secondary" onClick={() => navigate('/subjects')}>Annuler</Button>
            <Button type="submit" loading={isSubmitting}><Save className="h-4 w-4 mr-2" />{isEdit ? 'Mettre à jour' : 'Créer'}</Button>
          </div>
        </Card>
      </form>
    </div>
  );
}