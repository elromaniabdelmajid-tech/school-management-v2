import prisma from '../config/database.js';

const DAYS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const HOURS = ['08:00', '09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'];

export const scheduleController = {
  getByClass: async (req, res, next) => {
    try {
      const { classId } = req.params;
      const schedules = await prisma.schedule.findMany({
        where: { classId },
        include: {
          subject: { select: { id: true, name: true, code: true, color: true } },
          class: { select: { name: true } }
        },
        orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }]
      });

      const byDay = DAYS.map((day, index) => ({
        day, dayOfWeek: index + 1,
        slots: schedules.filter(s => s.dayOfWeek === index + 1)
      }));

      res.json({ success: true, data: { schedules, byDay, days: DAYS, hours: HOURS } });
    } catch (error) { next(error); }
  },

  getByTeacher: async (req, res, next) => {
    try {
      const schedules = await prisma.schedule.findMany({
        where: { teacherId: req.params.teacherId },
        include: { subject: { select: { name: true, color: true } }, class: { select: { name: true } } }
      });
      res.json({ success: true, data: { schedules } });
    } catch (error) { next(error); }
  },

  getAvailableSlots: async (req, res, next) => {
    try {
      const occupied = await prisma.schedule.findMany({
        where: { classId: req.params.classId },
        select: { dayOfWeek: true, startTime: true }
      });

      const allSlots = [];
      DAYS.forEach((day, dayIndex) => {
        for (let i = 0; i < HOURS.length - 1; i++) {
          allSlots.push({ dayOfWeek: dayIndex + 1, day, startTime: HOURS[i], endTime: HOURS[i + 1] });
        }
      });

      const available = allSlots.filter(slot =>
        !occupied.some(o => o.dayOfWeek === slot.dayOfWeek && o.startTime === slot.startTime)
      );

      res.json({ success: true, data: { available, total: allSlots.length, occupied: occupied.length } });
    } catch (error) { next(error); }
  },

  create: async (req, res, next) => {
    try {
      const { classId, subjectId, teacherId, dayOfWeek, startTime, endTime, room } = req.body;
      if (!classId || !subjectId || !dayOfWeek || !startTime || !endTime) {
        return res.status(400).json({ success: false, message: 'Champs requis manquants' });
      }

      const conflict = await prisma.schedule.findFirst({
        where: { classId, dayOfWeek: parseInt(dayOfWeek), startTime, endTime }
      });
      if (conflict) return res.status(400).json({ success: false, message: 'Créneau déjà occupé' });

      const schedule = await prisma.schedule.create({
        data: { classId, subjectId, teacherId, dayOfWeek: parseInt(dayOfWeek), startTime, endTime, room },
        include: { subject: { select: { name: true, color: true } } }
      });

      res.status(201).json({ success: true, data: schedule });
    } catch (error) { next(error); }
  },

  createBulk: async (req, res, next) => {
    try {
      const { schedules } = req.body;
      if (!schedules?.length) return res.status(400).json({ success: false, message: 'Tableau vide' });

      if (schedules.length > 0) {
        await prisma.schedule.deleteMany({ where: { classId: schedules[0].classId } });
      }

      const created = await prisma.schedule.createMany({
        data: schedules.map(s => ({
          classId: s.classId, subjectId: s.subjectId, teacherId: s.teacherId,
          dayOfWeek: parseInt(s.dayOfWeek), startTime: s.startTime, endTime: s.endTime, room: s.room
        }))
      });

      res.status(201).json({ success: true, data: { count: created.count } });
    } catch (error) { next(error); }
  },

  update: async (req, res, next) => {
    try {
      const schedule = await prisma.schedule.update({
        where: { id: req.params.id },
        data: req.body
      });
      res.json({ success: true, data: schedule });
    } catch (error) { next(error); }
  },

  delete: async (req, res, next) => {
    try {
      await prisma.schedule.delete({ where: { id: req.params.id } });
      res.json({ success: true, message: 'Créneau supprimé' });
    } catch (error) { next(error); }
  }
};