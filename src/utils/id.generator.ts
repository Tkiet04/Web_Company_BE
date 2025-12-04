import { Sonyflake } from 'sonyflake';

const sonyflake = new Sonyflake({
  machineId: 1, // in range 2^16
  epoch: Date.now(), // timestamp
});

export const generateId = (): string => {
  return sonyflake.nextId().toString();
};
