import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, Save, Camera } from 'lucide-react';
import { studentService } from '../../services/studentService';
import { classService } from '../../services/classService';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import toast from 'react-hot-toast';
import { GENDERS, BLOOD_GROUPS } from '../../utils/constants';

const studentSchema = z.object({
  firstName: z.string().min(2, 'Le prénom doit contenir au moins 2 caractères'),
  lastName: z.string().min(2, 'Le nom doit contenir au moins 2 caractères'),
  dateOfBirth: z.string().min(1, 'La date de naissance est requise'),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']),
  email: z.string().email('Email invalide').optional().or(z.literal('')),
  phone: z.string().optional(),
  address: z.string().optional(),
  bloodGroup: z.string().optional(),
  medicalNotes: z.string().optional(),
  classId: z.string().optional(),
});

export default function StudentForm() {
  const { id } = useParams();
  const isEdit = !!id;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [photoPreview, setPhotoPreview] = useState(null);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm({
    resolver: zodResolver(studentSchema),
  });

  const { data: studentData } = useQuery({
    queryKey: ['student', id],
    queryFn: () => studentService.getById(id),
    enabled: isEdit,
  });

  const { data: classesData } = useQuery({
    queryKey: ['classes-all'],
    queryFn: () => classService.getAll({ limit: 100 }),
  });

  useEffect(() => {
    if (studentData?.data) {
      const s = studentData.data;
      reset({
        firstName: s.firstName,
        lastName: s.lastName,
        dateOfBirth: new Date(s.dateOfBirth).toISOString().split('T')[0],
        gender: s.gender,
        phone: s.phone || '',
        email: s.user?.email || '',
        address: s.address || '',
        bloodGroup: s.bloodGroup || '',
        medicalNotes: s.medicalNotes || '',
        classId: s.classId || '',
      });
      if (s.photo) setPhotoPreview(s.photo);
    }
  }, [studentData, reset]);

  const createMutation = useMutation({
  mutationFn: (data) => studentService.create(data),
  onSuccess: (result) => {
    queryClient.invalidateQueries(['students']);
    toast.success('Élève créé');
    // Stocker l'ID pour l'upload photo
    return result;
  },
  onError: (error) => toast.error(error.response?.data?.message || 'Erreur'),
});

  const updateMutation = useMutation({
    mutationFn: (data) => studentService.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries(['students']);
      toast.success('Élève mis à jour');
      navigate('/students');
    },
    onError: (error) => toast.error(error.response?.data?.message || 'Erreur'),
  });
  
    const [photoFile, setPhotoFile] = useState(null);

const handlePhotoChange = (e) => {
  const file = e.target.files?.[0];
  if (file) {
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onloadend = () => setPhotoPreview(reader.result);
    reader.readAsDataURL(file);
  }
};

  const onSubmit = async (data) => {
  let studentId = id;
  
  if (isEdit) {
    await updateMutation.mutateAsync(data);
    studentId = id;
  } else {
    const result = await createMutation.mutateAsync(data);
    studentId = result?.data?.id;
  }

  // Upload photo si un fichier est sélectionné
  if (photoFile && studentId) {
    const formData = new FormData();
    formData.append('photo', photoFile);
    try {
      await studentService.uploadPhoto(studentId, formData);
      toast.success('Photo uploadée !');
    } catch (e) {
      toast.error('Erreur upload photo');
    }
  }

  navigate('/students');
};

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title={isEdit ? 'Modifier l\'élève' : 'Nouvel élève'}
        actions={
          <Button variant="secondary" size="sm" onClick={() => navigate('/students')}>
            <ArrowLeft className="h-4 w-4 mr-2" /> Retour
          </Button>
        }
      />

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Photo */}
          <Card className="lg:col-span-1">
            <div className="text-center">
              <div className="relative inline-block">
                <div className="h-40 w-40 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center overflow-hidden mx-auto">
                  {photoPreview ? (
                    <img src={photoPreview} alt="Photo" className="h-full w-full object-cover" />
                  ) : (
                    <Camera className="h-12 w-12 text-gray-400" />
                  )}
                </div>
                <label className="absolute bottom-0 right-0 bg-blue-600 text-white p-2 rounded-full cursor-pointer hover:bg-blue-700">
                  <Camera className="h-4 w-4" />
                  <input type="file" accept="image/*" className="hidden" />
                </label>
              </div>
              <p className="mt-3 text-sm text-gray-500">Photo de l'élève</p>
            </div>
          </Card>

          {/* Formulaire */}
          <Card className="lg:col-span-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium mb-2">Prénom *</label>
                <input {...register('firstName')} placeholder="Prénom"
                  className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" />
                {errors.firstName && <p className="mt-1 text-sm text-red-500">{errors.firstName.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Nom *</label>
                <input {...register('lastName')} placeholder="Nom"
                  className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" />
                {errors.lastName && <p className="mt-1 text-sm text-red-500">{errors.lastName.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Date de naissance *</label>
                <input type="date" {...register('dateOfBirth')}
                  className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" />
                {errors.dateOfBirth && <p className="mt-1 text-sm text-red-500">{errors.dateOfBirth.message}</p>}
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Genre *</label>
                <select {...register('gender')}
                  className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600">
                  {GENDERS.map(g => <option key={g.value} value={g.value}>{g.label}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Email</label>
                <input type="email" {...register('email')} placeholder="email@example.com"
                  className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Téléphone</label>
                <input {...register('phone')} placeholder="+212..."
                  className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" />
              </div>

              <div>
                <label className="block text-sm font-medium mb-2">Groupe sanguin</label>
                <select {...register('bloodGroup')}
                  className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600">
                  <option value="">Sélectionner</option>
                  {BLOOD_GROUPS.map(bg => <option key={bg} value={bg}>{bg}</option>)}
                </select>
              </div>

              {/* CLASSE - NOUVEAU CHAMP */}
              <div>
                <label className="block text-sm font-medium mb-2">Classe</label>
                <select {...register('classId')}
                  className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600">
                  <option value="">Sélectionner une classe</option>
                  {classesData?.data?.classes?.map(c => (
                    <option key={c.id} value={c.id}>{c.name} - {c.level}</option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-2">Adresse</label>
                <textarea {...register('address')} rows={3} placeholder="Adresse complète"
                  className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium mb-2">Notes médicales</label>
                <textarea {...register('medicalNotes')} rows={2} placeholder="Allergies, conditions médicales..."
                  className="w-full px-4 py-2 border rounded-lg dark:bg-gray-700 dark:border-gray-600" />
              </div>
            </div>

            <div className="mt-6 pt-6 border-t flex justify-end space-x-3">
              <Button type="button" variant="secondary" onClick={() => navigate('/students')}>Annuler</Button>
              <Button type="submit" loading={isSubmitting}>
                <Save className="h-4 w-4 mr-2" />{isEdit ? 'Mettre à jour' : 'Créer l\'élève'}
              </Button>
            </div>
          </Card>
        </div>
      </form>
    </div>
  );
}