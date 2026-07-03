import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Démarrage du seed...\n');

  const adminPassword = await bcrypt.hash('admin123', 12);
  const teacherPassword = await bcrypt.hash('teacher123', 12);
  const parentPassword = await bcrypt.hash('parent123', 12);
  const staffPassword = await bcrypt.hash('staff123', 12);

  // 1. Admin
  const admin = await prisma.user.upsert({
    where: { email: 'admin@school.com' },
    update: {},
    create: { email: 'admin@school.com', password: adminPassword, firstName: 'Admin', lastName: 'System', role: 'ADMIN', phone: '+212600000000' },
  });
  console.log('✅ Admin');

  // 2. Classes (upsert pour éviter doublons)
  const classesData = [
    { name: '6ème A', level: 'Collège', section: 'A', capacity: 35, roomNumber: 'A101' },
    { name: '6ème B', level: 'Collège', section: 'B', capacity: 35, roomNumber: 'A102' },
    { name: '5ème A', level: 'Collège', section: 'A', capacity: 30, roomNumber: 'B101' },
    { name: '4ème A', level: 'Collège', section: 'A', capacity: 30, roomNumber: 'C101' },
    { name: 'CP', level: 'Primaire', section: 'A', capacity: 25, roomNumber: 'P101' },
  ];

  const classes = [];
  for (const c of classesData) {
    const cls = await prisma.class.upsert({
      where: { name: c.name },
      update: {},
      create: { ...c, academicYear: '2025-2026' },
    });
    classes.push(cls);
  }
  console.log('✅ Classes :', classes.length);

  // 3. Enseignants
  const teachersData = [
    { email: 'mohammed@ecole.com', firstName: 'Mohammed', lastName: 'El Amrani', phone: '+212611111111', specialty: 'Mathématiques' },
    { email: 'fatima@ecole.com', firstName: 'Fatima', lastName: 'Benali', phone: '+212622222222', specialty: 'Français' },
    { email: 'hassan@ecole.com', firstName: 'Hassan', lastName: 'Ouardi', phone: '+212633333333', specialty: 'Sciences' },
    { email: 'khadija@ecole.com', firstName: 'Khadija', lastName: 'Mansouri', phone: '+212644444444', specialty: 'Arabe' },
    { email: 'youssef@ecole.com', firstName: 'Youssef', lastName: 'Taleb', phone: '+212655555555', specialty: 'Anglais' },
  ];

  const teachers = [];
  for (const t of teachersData) {
    await prisma.user.upsert({
      where: { email: t.email },
      update: {},
      create: { email: t.email, password: teacherPassword, firstName: t.firstName, lastName: t.lastName, role: 'TEACHER', phone: t.phone },
    });
    const teacher = await prisma.teacher.upsert({
      where: { userId: (await prisma.user.findUnique({ where: { email: t.email } })).id },
      update: {},
      create: { firstName: t.firstName, lastName: t.lastName, phone: t.phone, specialty: t.specialty, userId: (await prisma.user.findUnique({ where: { email: t.email } })).id },
    });
    teachers.push(teacher);
  }
  console.log('✅ Enseignants :', teachers.length);

  // 4. Matières pour 6ème A (supprimer anciennes puis recréer)
  await prisma.subject.deleteMany({ where: { classId: classes[0].id } });
  const subjects = await Promise.all([
    prisma.subject.create({ data: { name: 'Mathématiques', code: 'MATH601', coefficient: 3, hoursPerWeek: 5, color: '#3b82f6', classId: classes[0].id, teacherId: teachers[0].id } }),
    prisma.subject.create({ data: { name: 'Français', code: 'FR601', coefficient: 3, hoursPerWeek: 5, color: '#10b981', classId: classes[0].id, teacherId: teachers[1].id } }),
    prisma.subject.create({ data: { name: 'Sciences', code: 'SCI601', coefficient: 2, hoursPerWeek: 3, color: '#f59e0b', classId: classes[0].id, teacherId: teachers[2].id } }),
    prisma.subject.create({ data: { name: 'Arabe', code: 'AR601', coefficient: 2, hoursPerWeek: 4, color: '#ef4444', classId: classes[0].id, teacherId: teachers[3].id } }),
    prisma.subject.create({ data: { name: 'Anglais', code: 'ANG601', coefficient: 1, hoursPerWeek: 2, color: '#8b5cf6', classId: classes[0].id, teacherId: teachers[4].id } }),
  ]);
  console.log('✅ Matières :', subjects.length);

  // 5. Parents
    // 5. Parents
  const parentsData = [
    { email: 'ali@parent.com', firstName: 'Ali', lastName: 'Tazi', phone: '+212666666666', profession: 'Ingénieur' },
    { email: 'meriem@parent.com', firstName: 'Meriem', lastName: 'Benani', phone: '+212677777777', profession: 'Médecin' },
    { email: 'rachid@parent.com', firstName: 'Rachid', lastName: 'Idrissi', phone: '+212688888888', profession: 'Commerçant' },
    { email: 'samira@parent.com', firstName: 'Samira', lastName: 'Ouazzani', phone: '+212699999999', profession: 'Enseignante' },
  ];

  const parents = [];
  for (const p of parentsData) {
    await prisma.user.upsert({
      where: { email: p.email },
      update: {},
      create: { email: p.email, password: parentPassword, firstName: p.firstName, lastName: p.lastName, role: 'PARENT', phone: p.phone },
    });
    const userId = (await prisma.user.findUnique({ where: { email: p.email } })).id;
    
    const existing = await prisma.parent.findUnique({ where: { userId } });
    if (existing) {
      parents.push(existing);
    } else {
      const parent = await prisma.parent.create({ data: { firstName: p.firstName, lastName: p.lastName, phone: p.phone, profession: p.profession, userId } });
      parents.push(parent);
    }
  }
  console.log('✅ Parents :', parents.length);

  // 6. Élèves (supprimer anciens et recréer)
  await prisma.student.deleteMany({});
  const students = await Promise.all([
    prisma.student.create({ data: { studentId: 'STU250001', firstName: 'Youssef', lastName: 'Tazi', dateOfBirth: new Date('2014-03-15'), gender: 'MALE', phone: '+212601010101', address: 'Rabat, Agdal', bloodGroup: 'A+', classId: classes[0].id, parentId: parents[0].id } }),
    prisma.student.create({ data: { studentId: 'STU250002', firstName: 'Sara', lastName: 'Benani', dateOfBirth: new Date('2014-06-12'), gender: 'FEMALE', phone: '+212602020202', address: 'Casablanca, Maarif', bloodGroup: 'B+', classId: classes[0].id, parentId: parents[1].id } }),
    prisma.student.create({ data: { studentId: 'STU250003', firstName: 'Omar', lastName: 'Idrissi', dateOfBirth: new Date('2013-11-03'), gender: 'MALE', phone: '+212603030303', address: 'Marrakech, Guéliz', bloodGroup: 'O+', classId: classes[0].id, parentId: parents[2].id } }),
    prisma.student.create({ data: { studentId: 'STU250004', firstName: 'Aya', lastName: 'Ouazzani', dateOfBirth: new Date('2014-01-22'), gender: 'FEMALE', phone: '+212604040404', address: 'Tanger, Centre', bloodGroup: 'AB+', classId: classes[0].id, parentId: parents[3].id } }),
    prisma.student.create({ data: { studentId: 'STU250005', firstName: 'Mehdi', lastName: 'Alaoui', dateOfBirth: new Date('2014-08-10'), gender: 'MALE', phone: '+212605050505', address: 'Fès, Ville Nouvelle', bloodGroup: 'A-', classId: classes[0].id } }),
    prisma.student.create({ data: { studentId: 'STU250006', firstName: 'Inès', lastName: 'Chakib', dateOfBirth: new Date('2014-04-18'), gender: 'FEMALE', phone: '+212606060606', address: 'Rabat, Souissi', bloodGroup: 'B-', classId: classes[1].id } }),
    prisma.student.create({ data: { studentId: 'STU250007', firstName: 'Anas', lastName: 'Bennis', dateOfBirth: new Date('2014-09-25'), gender: 'MALE', phone: '+212607070707', address: 'Casablanca, Ain Diab', bloodGroup: 'O-', classId: classes[1].id } }),
    prisma.student.create({ data: { studentId: 'STU250008', firstName: 'Lina', lastName: 'Fassi', dateOfBirth: new Date('2014-12-07'), gender: 'FEMALE', phone: '+212608080808', address: 'Agadir, Centre', bloodGroup: 'A+', classId: classes[1].id } }),
  ]);
  console.log('✅ Élèves :', students.length);

  // 7. Inscriptions
  await prisma.enrollment.deleteMany({});
  await Promise.all(students.map(s => prisma.enrollment.create({ data: { studentId: s.id, academicYear: '2025-2026', status: 'ACTIVE' } })));
  console.log('✅ Inscriptions');

  // 8. Paiements
  await prisma.payment.deleteMany({});
  await Promise.all(students.map((s, i) => prisma.payment.create({ data: { studentId: s.id, amount: 1500, type: 'TUITION', dueDate: new Date('2025-10-01'), status: i < 5 ? 'PAID' : 'PENDING', paymentDate: i < 5 ? new Date('2025-09-15') : null, description: 'Frais scolarité 1er trimestre' } })));
  console.log('✅ Paiements');

  // 9. Notes
  await prisma.grade.deleteMany({});
  for (const student of students.slice(0, 4)) {
    for (const subject of subjects) {
      const val = [12, 14, 15, 16, 18, 10, 13, 17, 11, 19][Math.floor(Math.random() * 10)];
      await prisma.grade.create({ data: { studentId: student.id, subjectId: subject.id, value: val, type: 'EXAM', semester: 1 } });
    }
  }
  console.log('✅ Notes');

  // 10. Transport
  await prisma.transportStudent.deleteMany({});
  await prisma.transport.deleteMany({});
  const transport = await prisma.transport.create({ data: { routeName: 'Ligne Centre-Ville', vehicleNumber: '12345-A-20', driverName: 'Khalid Amrani', driverPhone: '+212610101010', capacity: 30, fee: 500, description: 'Ramassage centre-ville' } });
  for (const s of students.slice(0, 5)) await prisma.transportStudent.create({ data: { studentId: s.id, transportId: transport.id } });
  console.log('✅ Transport');

  // 11. Cantine
  await prisma.cantineStudent.deleteMany({});
  await prisma.cantine.deleteMany({});
  const cantine = await prisma.cantine.create({ data: { name: 'Petit déjeuner', description: 'Pain, thé, œufs, jus orange', fee: 50 } });
  for (const s of students.slice(0, 3)) await prisma.cantineStudent.create({ data: { studentId: s.id, cantineId: cantine.id } });
  console.log('✅ Cantine');

  // 12. Personnel
  const staffData = [
    { email: 'nadia@ecole.com', firstName: 'Nadia', lastName: 'Berrada', position: 'Secrétaire', phone: '+212620202020' },
    { email: null, firstName: 'Driss', lastName: 'Alami', position: 'Agent entretien', phone: '+212630303030' },
  ];
  for (const s of staffData) {
    if (s.email) {
      await prisma.user.upsert({ where: { email: s.email }, update: {}, create: { email: s.email, password: staffPassword, firstName: s.firstName, lastName: s.lastName, role: 'STAFF', phone: s.phone } });
      const userId = (await prisma.user.findUnique({ where: { email: s.email } })).id;
      const existing = await prisma.staff.findUnique({ where: { userId } });
      if (!existing) await prisma.staff.create({ data: { firstName: s.firstName, lastName: s.lastName, position: s.position, phone: s.phone, userId } });
    }
  }
  console.log('✅ Personnel');

  // 13. Stock
  await prisma.stockMovement.deleteMany({});
  await prisma.product.deleteMany({});
  await Promise.all([
    prisma.product.create({ data: { name: 'Cahier 200p', category: 'FOURNITURE', quantity: 150, minQuantity: 20, unit: 'pièce', price: 12, location: 'Armoire A' } }),
    prisma.product.create({ data: { name: 'Stylo bleu', category: 'FOURNITURE', quantity: 500, minQuantity: 50, unit: 'pièce', price: 3, location: 'Armoire A' } }),
    prisma.product.create({ data: { name: 'Craie blanche', category: 'MATERIEL', quantity: 30, minQuantity: 10, unit: 'boîte', price: 25, location: 'Armoire B' } }),
    prisma.product.create({ data: { name: 'Papier A4', category: 'FOURNITURE', quantity: 20, minQuantity: 15, unit: 'rame', price: 45, location: 'Armoire C' } }),
    prisma.product.create({ data: { name: 'Désinfectant', category: 'ENTRETIEN', quantity: 8, minQuantity: 5, unit: 'litre', price: 35, location: 'Local entretien' } }),
  ]);
  console.log('✅ Stock');

  console.log('\n🎉 Seed terminé avec succès !');
}

main().catch(e => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());