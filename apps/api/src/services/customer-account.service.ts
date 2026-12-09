import { Booking, Customer, Tour, TourDeparture } from "../models";

export type CustomerOwnBooking = Booking & { tour: Tour | null; departure: TourDeparture | null; customer: Customer };

/** The authenticated customer's own bookings — filtered by customerId AND
 * acentaId together, never customerId alone, so a token can never surface
 * another agency's copy of a booking even in the (currently impossible,
 * since email+agency is unique) case of a shared customer id. */
export async function listOwnBookings(acentaId: string, customerId: string): Promise<CustomerOwnBooking[]> {
  const customer = await Customer.findOne({ where: { id: customerId, acentaId } });
  if (!customer) return [];

  const bookings = await Booking.findAll({
    where: { customerId, acentaId },
    include: [
      { model: Tour, as: "tour" },
      { model: TourDeparture, as: "departure" },
    ],
    order: [["createdAt", "DESC"]],
  });

  return bookings.map((booking) => Object.assign(booking, { customer })) as CustomerOwnBooking[];
}
