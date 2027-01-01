import { AppController } from './app.controller.js';

describe('AppController', () => {
  it('returns the service health status', () => {
    expect(new AppController().getHealth()).toEqual({
      status: 'ok',
      service: 'homezy-api',
    });
  });
});
