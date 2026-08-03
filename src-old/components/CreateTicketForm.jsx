import React, { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';

const CreateTicketForm = ({ onSubmit }) => {
  const {
    handleSubmit,
    control,
    register,
    formState: { errors },
  } = useForm();

  const [file, setFile] = useState(null);

  const handleFileChange = (event) => {
    setFile(event.target.files[0]);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <div>
        <label htmlFor="title">Title</label>
        <Controller
          name="title"
          control={control}
          defaultValue=""
          rules={{ required: 'Title is required' }}
          render={({ field }) => <input id="title" {...field} />}
        />
        {errors.title && <p>{errors.title.message}</p>}
      </div>

      <div>
        <label htmlFor="description">Description</label>
        <textarea id="description" {...register('description', { required: 'Description is required' })} />
        {errors.description && <p>{errors.description.message}</p>}
      </div>

      <div>
        <label htmlFor="category">Category</label>
        <select id="category" {...register('category', { required: 'Category is required' })}>
          <option value="">Select category</option>
          <option value="bug">Bug</option>
          <option value="feature">Feature</option>
          <option value="task">Task</option>
        </select>
        {errors.category && <p>{errors.category.message}</p>}
      </div>

      <div>
        <label htmlFor="priority">Priority</label>
        <select id="priority" {...register('priority', { required: 'Priority is required' })}>
          <option value="">Select priority</option>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
        {errors.priority && <p>{errors.priority.message}</p>}
      </div>

      <div>
        <label htmlFor="attachment">Attachment</label>
        <input type="file" id="attachment" onChange={handleFileChange} />
        {file && <p>{file.name}</p>}
      </div>

      <button type="submit">Submit</button>
    </form>
  );
};

export default CreateTicketForm;