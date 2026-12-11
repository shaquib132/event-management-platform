import api from './api';

// All workspace + public API calls live here, so if an endpoint differs from your Phase 1/2
// backend you only change it in this one file.

export const getEvent = async (eventId) => {
  const { data } = await api.get(`/events/${eventId}`);
  return data.event || data;
};

// Basic details go as multipart/form-data because of the banner / logo upload.
export const updateEventDetails = async (eventId, formData) => {
  const { data } = await api.put(`/events/${eventId}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.event || data;
};

// JSON updates: landingPageConfig, formFields, status, maxCapacity, registrationStart/End.
export const updateEvent = async (eventId, payload) => {
  const { data } = await api.put(`/events/${eventId}`, payload);
  return data.event || data;
};

export const getTickets = async (eventId) => {
  const { data } = await api.get(`/events/${eventId}/tickets`);
  return data.tickets || data.ticketCategories || data;
};

export const saveTickets = async (eventId, tickets) => {
  const { data } = await api.post(`/events/${eventId}/tickets`, { tickets });
  return data.tickets || data.ticketCategories || data;
};

export const getParticipants = async (eventId, params) => {
  const { data } = await api.get(`/events/${eventId}/participants`, { params });
  return data.participants || data.registrations || data;
};

export const exportParticipantsCsv = async (eventId) => {
  const { data } = await api.get(`/events/${eventId}/export-csv`, { responseType: 'blob' });
  return data;
};

export const getPublicEvent = async (slug) => {
  const { data } = await api.get(`/public/events/${slug}`);
  const event = data.event || data;
  const tickets = data.ticketCategories || event.ticketCategories || event.tickets || [];
  return { event, tickets };
};

export const registerForEvent = async (slug, payload) => {
  const { data } = await api.post(`/public/events/${slug}/register`, payload);
  return data.registration || data;
};
