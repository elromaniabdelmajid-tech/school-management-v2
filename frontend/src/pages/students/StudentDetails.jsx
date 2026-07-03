import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Edit, QrCode, FileText, Mail, Phone, MapPin, Calendar, Droplets, Heart } from 'lucide-react';
import { studentService } from '../../services/studentService';
import PageHeader from '../../components/common/PageHeader';
import Button from '../../components/common/Button';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import { formatDate } from '../../utils/helpers';
import toast from 'react-hot-toast';
import { Send } from 'lucide-react';
import { notificationService } from '../../services/notificationService';

export default function StudentDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data, isLoading } = useQuery({
    queryKey: ['student', id],
    queryFn: () => studentService.getById(id),
  });

  const student = data?.data;

  const handleGenerateQrCode = async () => {
    try {
      const result = await studentService.generateQrCode(id);
      // Afficher le QR code dans une nouvelle fenêtre
      const win = window.open('', '_blank', 'width=500,height=500');
      win.document.write(`<img src="${result.data.qrCode}" alt="QR Code" style="width:100%"/>`);
    } catch (error) {
      toast.error('Erreur lors de la génération du QR code');
    }
  };
  
  const sendBulletin = async () => {
  try {
    await notificationService.sendBulletin(id);
    toast.success('Bulletin envoyé au parent !');
  } catch (e) {
    toast.error(e.response?.data?.message || 'Erreur');
  }
};

  const handleGenerateCard = async () => {
    try {
      const blob = await studentService.generateCard(id);
      const url = window.URL.createObjectURL(blob);
      window.open(url);
    } catch (error) {
      toast.error('Erreur lors de la génération de la carte');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600" />
      </div>
    );
  }

  if (!student) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">Élève non trouvé</p>
      </div>
    );
  }
  

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title={`${student.firstName} ${student.lastName}`}
        description={`ID: ${student.studentId}`}
        actions={
          <>
            <Button variant="secondary" size="sm" onClick={() => navigate('/students')}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Retour
            </Button>
            <Button variant="outline" size="sm" onClick={handleGenerateQrCode}>
              <QrCode className="h-4 w-4 mr-2" />
              QR Code
            </Button>
            <Button variant="outline" size="sm" onClick={handleGenerateCard}>
              <FileText className="h-4 w-4 mr-2" />
              Carte PDF
            </Button>
            <Button size="sm" onClick={() => navigate(`/students/${id}/edit`)}>
              <Edit className="h-4 w-4 mr-2" />
              Modifier
            </Button>
			
			<Button variant="outline" size="sm" onClick={sendBulletin}>
  <Send className="h-4 w-4 mr-2" />
  Envoyer bulletin
</Button>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Informations personnelles */}
        <Card className="lg:col-span-2">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
            Informations personnelles
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center space-x-3">
              <Calendar className="h-5 w-5 text-gray-400" />
              <div>
                <p className="text-sm text-gray-500">Date de naissance</p>
                <p className="text-gray-900 dark:text-white">{formatDate(student.dateOfBirth)}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Droplets className="h-5 w-5 text-gray-400" />
              <div>
                <p className="text-sm text-gray-500">Groupe sanguin</p>
                <p className="text-gray-900 dark:text-white">{student.bloodGroup || 'Non spécifié'}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Phone className="h-5 w-5 text-gray-400" />
              <div>
                <p className="text-sm text-gray-500">Téléphone</p>
                <p className="text-gray-900 dark:text-white">{student.phone || 'Non spécifié'}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <Mail className="h-5 w-5 text-gray-400" />
              <div>
                <p className="text-sm text-gray-500">Email</p>
                <p className="text-gray-900 dark:text-white">{student.user?.email || 'Non spécifié'}</p>
              </div>
            </div>
            <div className="flex items-start space-x-3 md:col-span-2">
              <MapPin className="h-5 w-5 text-gray-400 mt-0.5" />
              <div>
                <p className="text-sm text-gray-500">Adresse</p>
                <p className="text-gray-900 dark:text-white">{student.address || 'Non spécifiée'}</p>
              </div>
            </div>
          </div>

          {student.medicalNotes && (
            <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
              <div className="flex items-start space-x-3">
                <Heart className="h-5 w-5 text-red-400 mt-0.5" />
                <div>
                  <p className="text-sm text-gray-500">Notes médicales</p>
                  <p className="text-gray-900 dark:text-white">{student.medicalNotes}</p>
                </div>
              </div>
            </div>
          )}
        </Card>

        {/* Photo et informations rapides */}
        <div className="space-y-6">
          <Card className="text-center">
            <div className="h-32 w-32 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center overflow-hidden mx-auto">
              {student.photo ? (
                <img src={student.photo} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="text-4xl text-gray-400">
                  {student.firstName?.charAt(0)}{student.lastName?.charAt(0)}
                </span>
              )}
            </div>
            <h3 className="mt-4 text-lg font-semibold text-gray-900 dark:text-white">
              {student.firstName} {student.lastName}
            </h3>
            <Badge variant="info" className="mt-2">
              {student.class?.name || 'Sans classe'}
            </Badge>
          </Card>

          <Card>
            <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase mb-3">
              Scolarité
            </h3>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Classe</span>
                <span className="text-sm font-medium">{student.class?.name || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Niveau</span>
                <span className="text-sm font-medium">{student.class?.level || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Année</span>
                <span className="text-sm font-medium">{student.class?.academicYear || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Inscrit le</span>
                <span className="text-sm font-medium">{formatDate(student.enrollmentDate)}</span>
              </div>
            </div>
          </Card>

          {student.parent && (
            <Card>
              <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase mb-3">
                Parent
              </h3>
              <p className="font-medium text-gray-900 dark:text-white">
                {student.parent.firstName} {student.parent.lastName}
              </p>
              <p className="text-sm text-gray-500">{student.parent.phone}</p>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}