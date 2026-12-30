'use client';
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';

export default function Ticket({ booking }) {
  const [image, setImage] = useState('');

  useEffect(() => {
    QRCode.toDataURL(booking.id, { width: 220 }).then(setImage);
  }, [booking.id]);

  return (
    <div>
      <p>Your seat is confirmed.</p>
      {image && <img src={image} alt="QR ticket" />}
      <p>Ticket ID: {booking.id}</p>
    </div>
  );
}