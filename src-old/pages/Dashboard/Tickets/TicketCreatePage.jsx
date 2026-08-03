import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ticketValidationSchema } from '../validation/ticketValidationSchema';
import CreateTicketForm from '../components/CreateTicketForm';
import { createTicket } from '../services/ticketService';

const TicketCreatePage = () => {
  const { handleSubmit, control } = useForm({
    resolver: zodResolver(ticketValidationSchema),
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  const onSubmit = async (data) => {
    setLoading(true);
    setError(null);

    try {
      const attachment = data.attachment && data.attachment[0];
      await createTicket('currentUserId', data, attachment);
      navigate('/dashboard/tickets');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1>Create Ticket</h1>
      {error && <div style={{ color: 'red' }}>Error: {error}</div>}
      <CreateTicketForm onSubmit={handleSubmit(onSubmit)} control={control} />
      {loading && <p>Loading...</p>}
    </div>
  );
};

export default TicketCreatePage;