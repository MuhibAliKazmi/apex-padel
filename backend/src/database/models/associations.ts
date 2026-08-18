import { User } from './user.model';
import { Booking } from './booking.model';
import { Court } from './court.model';
import { Payment } from './payment.model';
import { CourtBlock } from './court-block.model';

export function defineAssociations(): void {
  User.hasMany(Booking, { foreignKey: 'userId', as: 'bookings' });
  Booking.belongsTo(User, { foreignKey: 'userId', as: 'customer' });
  Booking.belongsTo(Court, { foreignKey: 'courtId', as: 'court' });
  Booking.hasOne(Payment, { foreignKey: 'bookingId', as: 'payment' });

  Court.hasMany(Booking, { foreignKey: 'courtId', as: 'bookings' });
  Court.hasMany(CourtBlock, { foreignKey: 'courtId', as: 'blocks' });
  CourtBlock.belongsTo(Court, { foreignKey: 'courtId', as: 'court' });

  Payment.belongsTo(Booking, { foreignKey: 'bookingId', as: 'booking' });
}