import { randomBytes } from 'node:crypto';
import { CITY, COOP_PROJECTS, companyFocus } from '../public/catalog.mjs';
import { ledger, requireRule, workCapacity } from './game.mjs';

async function read(db, code) {
  const room = await db.rooms.read(code);
  if (!room) return null;
  room.members.forEach((member, index) => {
    member.slot ??= index + 1;
  });
  room.nextSlot ??= Math.max(0, ...room.members.map(({ slot }) => slot)) + 1;
  room.open ??= true;
  room.project ??= 'creative';
  return room;
}

export async function roomFor(db, code, id) {
  const room = code && await read(db, code);
  if (!room) return null;
  return {
    code,
    title: room.title,
    open: room.open,
    project: room.project,
    work: room.work,
    reward: room.reward,
    progress: room.progress,
    members: room.members.map(({ id: memberId, ...details }) => ({
      ...details,
      you: memberId === id,
      host: memberId === room.host,
    })),
  };
}

export async function handleRoom(db, id, game, input, clearCompanyRoom) {
  const room = game.roomCode && await read(db, game.roomCode);
  const member = room?.members.find((entry) => entry.id === id);
  if (input.type === 'create' || input.type === 'join') {
    requireRule(!member, 'Công ty đã có phòng co-op.');
    const entry = { id, name: game.name, contribution: 0, lastDay: 0, claimed: false };
    if (input.type === 'create') {
      const project = input.project ?? (game.reputation >= CITY[1].unlock ? 'creative' : 'starter');
      requireRule(Object.hasOwn(COOP_PROJECTS, project), 'Dự án co-op không có trong thành phố.');
      const { title, district, work, reward } = COOP_PROJECTS[project];
      requireRule(
        game.reputation >= CITY[district].unlock,
        `Cần ${CITY[district].unlock} danh tiếng cho dự án này.`,
      );
      let code;
      do {
        code = randomBytes(4).toString('hex').toUpperCase();
      } while (await read(db, code));
      await db.rooms.write(code, {
        code,
        host: id,
        title,
        project,
        work,
        reward,
        open: true,
        nextSlot: 2,
        progress: 0,
        members: [{ ...entry, slot: 1 }],
      });
      game.roomCode = code;
      return;
    }
    const code = typeof input.code === 'string' ? input.code.trim().toUpperCase() : '';
    requireRule(/^[A-F0-9]{8}$/.test(code), 'Mã phòng cần 8 ký tự.');
    const target = await read(db, code);
    requireRule(
      target && target.open && target.progress < target.work && target.members.length < 4,
      'Phòng không tồn tại, đã khóa, đã đầy hoặc đã hoàn thành.',
    );
    const zone = CITY[COOP_PROJECTS[target.project].district];
    requireRule(game.reputation >= zone.unlock, `Cần ${zone.unlock} danh tiếng để tham gia dự án này.`);
    target.members.push({ ...entry, slot: target.nextSlot++ });
    await db.rooms.write(code, target);
    game.roomCode = code;
    return;
  }

  requireRule(member, 'Công ty chưa vào phòng co-op.');
  if (input.type === 'contribute') {
    requireRule(room.members.length >= 2, 'Hãy mời ít nhất một công ty khác.');
    requireRule(room.progress < room.work, 'Dự án đã hoàn thành.');
    requireRule(
      member.lastDay !== game.day && game.founderHours <= 4,
      'CEO cần 4 giờ trống, tối đa một lần góp sức mỗi ngày.',
    );
    const contribution = Math.min(
      room.work - room.progress,
      Math.round(workCapacity(game, game.ceo, companyFocus(game.sector, game.specialty).skill, 4)),
    );
    member.contribution += contribution;
    room.progress += contribution;
    member.lastDay = game.day;
    game.founderHours += 4;
  } else if (input.type === 'claim') {
    requireRule(
      room.progress >= room.work && member.contribution > 0 && !member.claimed,
      'Thù lao hiện chưa khả dụng.',
    );
    member.claimed = true;
    const payout = Math.floor((room.reward * member.contribution) / room.work);
    ledger(game, payout, `Thù lao co-op · ${room.title}`, 'income');
    game.reputation = Math.min(100, game.reputation + 4);
  } else if (input.type === 'setJoining') {
    requireRule(
      room.host === id && typeof input.open === 'boolean',
      'Chỉ chủ phòng có thể thay đổi quyền vào phòng.',
    );
    requireRule(room.progress < room.work, 'Dự án đã hoàn thành.');
    room.open = input.open;
  } else if (input.type === 'remove') {
    requireRule(
      room.host === id && input.confirmRemove === true,
      'Chủ phòng cần xác nhận mời thành viên rời phòng.',
    );
    requireRule(room.progress < room.work, 'Dự án đã xong. Hãy để các thành viên nhận thù lao.');
    const leaving = room.members.find(({ slot }) => slot === input.slot);
    requireRule(
      leaving && leaving.id !== id && typeof clearCompanyRoom === 'function',
      'Không tìm thấy thành viên để mời ra.',
    );
    room.progress -= leaving.contribution;
    room.members = room.members.filter((person) => person.id !== leaving.id);
    await clearCompanyRoom(leaving.id);
  } else if (input.type === 'leave') {
    const finished = room.progress >= room.work;
    requireRule(!finished || !member.contribution || member.claimed, 'Hãy nhận thù lao trước khi rời phòng.');
    requireRule(
      finished || !member.contribution || input.confirmLeave === true,
      'Xác nhận rời và rút phần công đã góp.',
    );
    if (!finished) room.progress -= member.contribution;
    game.roomCode = null;
    room.members = room.members.filter((entry) => entry.id !== id);
    if (room.members.length === 0) {
      await db.rooms.remove(room.code);
      return;
    }
    if (room.host === id) room.host = room.members[0].id;
  } else {
    requireRule(false, 'Hành động phòng không hợp lệ.');
  }
  await db.rooms.write(room.code, room);
}
