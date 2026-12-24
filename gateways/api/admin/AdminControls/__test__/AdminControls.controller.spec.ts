import { Request, Response } from 'express';
// Import through index.ts so the barrel re-export is itself covered.
import { AdminControlsController } from '../index';

/**
 * Unit tests for AdminControlsController (100% line + branch coverage).
 *
 * The controller is a thin wrapper over `prisma.adminControls`: GET finds-or-
 * creates the singleton row, PUT builds a sparse update payload from
 * `req.body` and finds-or-creates/updates it. Every `if (x !== undefined)`
 * guard in update is exercised on BOTH sides (defined and undefined).
 */

type Spy = jest.Mock<Promise<unknown>>;

const ALL_FIELDS: Record<string, unknown> = {
  adminTwoLevel: true,
  adminManagerOnly: false,
  adminAdditionalApproval: true,
  adminApprover: 7,
  signInStyle: 'centered',
  signUpStyle: 'minimal',
  forgotPasswordStyle: 'plain',
  theme: 'dark',
  maxHoursPerDay: 9,
  allowOverMaxHours: true,
  updatedBy: 42,
};

/** Builds a mock prisma whose adminControls methods are fresh jest.fn() spies. */
function mockPrisma() {
  const prisma: {
    adminControls: {
      findFirst: Spy;
      create: Spy;
      update: Spy;
    };
  } = {
    adminControls: {
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
  };
  return prisma;
}

/** Minimal Express req/res pair backed by a body payload. */
function mockReqRes(body: Record<string, unknown>) {
  let payload: unknown;
  const res = {
    json: jest.fn((p: unknown) => {
      payload = p;
      return res;
    }),
  } as unknown as jest.Mock & Response;
  const req = { body } as unknown as Request;
  return { req, res, getSent: () => payload };
}

describe('AdminControlsController', () => {
  let controller: AdminControlsController;
  let prisma: ReturnType<typeof mockPrisma>;

  beforeEach(() => {
    prisma = mockPrisma();
    controller = new AdminControlsController(prisma);
  });

  describe('get', () => {
    it('finds and returns an existing controls row', async () => {
      const row = { id: 1, theme: 'light' };
      prisma.adminControls.findFirst.mockResolvedValue(row);

      const { req, res, getSent } = mockReqRes({});
      await controller.get(req, res);

      expect(prisma.adminControls.findFirst).toHaveBeenCalledTimes(1);
      expect(prisma.adminControls.findFirst).toHaveBeenCalledWith();
      expect(prisma.adminControls.create).not.toHaveBeenCalled();
      expect(res.json).toHaveBeenCalledWith({ data: row, message: 'Admin controls retrieved' });
      expect(getSent()).toEqual({ data: row, message: 'Admin controls retrieved' });
    });

    it('creates the row when none exists yet, then returns it', async () => {
      const created = { id: 1 };
      prisma.adminControls.findFirst.mockResolvedValue(null);
      prisma.adminControls.create.mockResolvedValue(created);

      const { req, res, getSent } = mockReqRes({});
      await controller.get(req, res);

      expect(prisma.adminControls.findFirst).toHaveBeenCalledTimes(1);
      expect(prisma.adminControls.create).toHaveBeenCalledTimes(1);
      expect(prisma.adminControls.create).toHaveBeenCalledWith({ data: {} });
      expect(res.json).toHaveBeenCalledWith({ data: created, message: 'Admin controls retrieved' });
      expect(getSent()).toEqual({ data: created, message: 'Admin controls retrieved' });
    });

    it('propagates prisma errors to the caller (no catch in handler)', async () => {
      const err = new Error('db down');
      prisma.adminControls.findFirst.mockRejectedValue(err);

      const { req, res } = mockReqRes({});
      await expect(controller.get(req, res)).rejects.toBe(err);
      expect(res.json).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    /** Runs update with the given body. Pass `existingRow` to exercise the
     *  update path; omit it (default) to exercise the create path. */
    async function runUpdate(
      body: Record<string, unknown>,
      existingRow: Record<string, unknown> | null = null,
    ): Promise<{
      sent: unknown;
      create: Spy;
      update: Spy;
      findFirst: Spy;
    }> {
      const row = { id: 3, ...body };
      prisma.adminControls.findFirst.mockResolvedValue(existingRow ? { id: 3 } : null);
      prisma.adminControls.create.mockImplementation((arg: unknown) => Promise.resolve(row));
      prisma.adminControls.update.mockImplementation((arg: unknown) => Promise.resolve(row));

      const { req, res, getSent } = mockReqRes(body);
      await controller.update(req, res as unknown as Response);
      return {
        sent: getSent(),
        create: prisma.adminControls.create,
        update: prisma.adminControls.update,
        findFirst: prisma.adminControls.findFirst,
      };
    }

    it('includes every provided field in the payload (create path, no existing row)', async () => {
      const { sent, create, update, findFirst } = await runUpdate({ ...ALL_FIELDS });

      expect(findFirst).toHaveBeenCalledTimes(1);
      expect(update).not.toHaveBeenCalled();
      expect(create).toHaveBeenCalledTimes(1);
      expect(create).toHaveBeenCalledWith({ data: { ...ALL_FIELDS } });
      expect(sent).toEqual({ data: { id: 3, ...ALL_FIELDS }, message: 'Admin controls updated' });
    });

    it('includes every provided field in the payload (update path, existing row)', async () => {
      const { sent, create, update } = await runUpdate(
        { ...ALL_FIELDS },
        { id: 3, theme: 'light' },
      );

      expect(create).not.toHaveBeenCalled();
      expect(update).toHaveBeenCalledTimes(1);
      expect(update).toHaveBeenCalledWith({ where: { id: 3 }, data: { ...ALL_FIELDS } });
      expect(sent).toEqual({ data: { id: 3, ...ALL_FIELDS }, message: 'Admin controls updated' });
    });

    // Each `if (field !== undefined)` has its own "defined" and "undefined"
    // sides. These single-field cases pin both sides per field.
    (
      [
        'adminTwoLevel',
        'adminManagerOnly',
        'adminAdditionalApproval',
        'adminApprover',
        'signInStyle',
        'signUpStyle',
        'forgotPasswordStyle',
        'theme',
        'maxHoursPerDay',
        'allowOverMaxHours',
        'updatedBy',
      ] as const
    ).forEach((field) => {
      it(`${field}: present in body → included; absent → omitted`, async () => {
        // defined side
        const withField = await runUpdate({ [field]: 'value' });
        expect(withField.create).toHaveBeenCalledWith({ data: { [field]: 'value' } });

        // undefined side: every other key present, this one absent
        const others = Object.keys(ALL_FIELDS).filter((k) => k !== field);
        const sparseBody: Record<string, unknown> = {};
        others.forEach((k) => (sparseBody[k] = ALL_FIELDS[k]));
        const withoutField = await runUpdate(sparseBody);
        const expectedWithout: Record<string, unknown> = {};
        others.forEach((k) => (expectedWithout[k] = ALL_FIELDS[k]));
        expect(withoutField.create).toHaveBeenCalledWith({ data: expectedWithout });
        // The key itself must be absent, not undefined-valued, in the payload.
        expect(withoutField.create.mock.calls[0][0]).not.toHaveProperty(field);
      });
    });

    it('sends an empty payload when no fields are present (all undefined)', async () => {
      const { create, sent } = await runUpdate({});
      expect(create).toHaveBeenCalledTimes(1);
      expect(create).toHaveBeenCalledWith({ data: {} });
      expect(sent).toEqual({ data: { id: 3 }, message: 'Admin controls updated' });
    });

    it('propagates prisma errors from the create path', async () => {
      const err = new Error('db down');
      prisma.adminControls.findFirst.mockResolvedValue(null);
      prisma.adminControls.create.mockRejectedValue(err);

      const { req, res } = mockReqRes(ALL_FIELDS);
      await expect(controller.update(req, res)).rejects.toBe(err);
      expect(res.json).not.toHaveBeenCalled();
    });

    it('propagates prisma errors from the update path', async () => {
      const err = new Error('db down');
      prisma.adminControls.findFirst.mockResolvedValue({ id: 3 });
      prisma.adminControls.update.mockRejectedValue(err);

      const { req, res } = mockReqRes(ALL_FIELDS);
      await expect(controller.update(req, res)).rejects.toBe(err);
      expect(res.json).not.toHaveBeenCalled();
    });
  });
});
