import { Routes, Route, Navigate } from 'react-router-dom';
import PrivateRoute from './PrivateRoute';
import MainLayout from '../layouts/MainLayout';
import Login from '../pages/Login';
import Dashboard from '../pages/Dashboard';
import StudentsList from '../pages/students/StudentsList';
import StudentDetails from '../pages/students/StudentDetails';
import StudentForm from '../pages/students/StudentForm';
import TeachersList from '../pages/teachers/TeachersList';
import TeacherForm from '../pages/teachers/TeacherForm';
import ParentsList from '../pages/parents/ParentsList';
import ParentForm from '../pages/parents/ParentForm';
import ClassesList from '../pages/classes/ClassesList';
import ClassForm from '../pages/classes/ClassForm';
import SubjectsList from '../pages/subjects/SubjectsList';
import SubjectForm from '../pages/subjects/SubjectForm';
import EnrollmentsList from '../pages/enrollments/EnrollmentsList';
import PaymentsList from '../pages/payments/PaymentsList';
import GradesList from '../pages/grades/GradesList';
import ReportsList from '../pages/reports/ReportsList';
import ScheduleList from '../pages/schedule/ScheduleList';
import TransportList from '../pages/transport/TransportList';
import CantineList from '../pages/cantine/CantineList';
import StockList from '../pages/stock/StockList';
import StaffList from '../pages/staff/StaffList';
import StatisticsPage from '../pages/statistics/StatisticsPage';
import SettingsPage from '../pages/settings/SettingsPage';

export default function AppRoutes() {
  return (
    <Routes>
      {/* Route publique */}
      <Route path="/login" element={<Login />} />

      {/* Routes protégées */}
      <Route
        path="/"
        element={
          <PrivateRoute>
            <MainLayout />
          </PrivateRoute>
        }
      >
        <Route index element={<Dashboard />} />

        {/* Élèves */}
        <Route path="students" element={<StudentsList />} />
        <Route path="students/new" element={<StudentForm />} />
        <Route path="students/:id" element={<StudentDetails />} />
        <Route path="students/:id/edit" element={<StudentForm />} />

        {/* Enseignants */}
        <Route path="teachers" element={<TeachersList />} />
        <Route path="teachers/new" element={<TeacherForm />} />
        <Route path="teachers/:id/edit" element={<TeacherForm />} />

        {/* Parents */}
        <Route path="parents" element={<ParentsList />} />
        <Route path="parents/new" element={<ParentForm />} />
        <Route path="parents/:id/edit" element={<ParentForm />} />

        {/* Classes */}
        <Route path="classes" element={<ClassesList />} />
        <Route path="classes/new" element={<ClassForm />} />
        <Route path="classes/:id/edit" element={<ClassForm />} />

        {/* Matières */}
        <Route path="subjects" element={<SubjectsList />} />
        <Route path="subjects/new" element={<SubjectForm />} />
        <Route path="subjects/:id/edit" element={<SubjectForm />} />

        {/* Inscriptions */}
        <Route path="enrollments" element={<EnrollmentsList />} />

        {/* Paiements */}
        <Route path="payments" element={<PaymentsList />} />

        {/* Notes */}
        <Route path="grades" element={<GradesList />} />

        {/* Bulletins */}
        <Route path="reports" element={<ReportsList />} />

        {/* Emploi du temps */}
        <Route path="schedule" element={<ScheduleList />} />

        {/* Transport */}
        <Route path="transport" element={<TransportList />} />

        {/* Cantine */}
        <Route path="cantine" element={<CantineList />} />

        {/* Stock */}
        <Route path="stock" element={<StockList />} />

        {/* Personnel */}
        <Route path="staff" element={<StaffList />} />

        {/* Statistiques */}
        <Route path="statistics" element={<StatisticsPage />} />

        {/* Paramètres */}
        <Route path="settings" element={<SettingsPage />} />
        <Route path="profile" element={<SettingsPage />} />
      </Route>

      {/* 404 */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}