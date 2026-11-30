import { Platform } from 'react-native';
import * as SQLite from 'expo-sqlite';
import { openDatabase, prepareDatabase } from '../expoSqliteDriver';

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(),
  deleteDatabaseAsync: jest.fn(),
  openDatabaseSync: jest.fn(),
}));

describe('expoSqliteDriver web recovery', () => {
  const originalOs = Platform.OS;

  beforeEach(() => {
    jest.clearAllMocks();
    (Platform as { OS: string }).OS = 'web';
    (SQLite.deleteDatabaseAsync as jest.Mock).mockResolvedValue(undefined);
    (SQLite.openDatabaseSync as jest.Mock).mockReturnValue({
      execSync: jest.fn(),
      getAllSync: jest.fn(),
      getFirstSync: jest.fn(),
      withTransactionSync: jest.fn(),
    });
  });

  afterAll(() => {
    (Platform as { OS: string }).OS = originalOs;
  });

  test('verifies healthy web database and keeps persistent name', async () => {
    const db = {
      getFirstAsync: jest.fn().mockResolvedValue({ 1: 1 }),
      closeAsync: jest.fn().mockResolvedValue(undefined),
    };
    (SQLite.openDatabaseAsync as jest.Mock).mockResolvedValue(db);

    await prepareDatabase('prutasai.db');
    openDatabase();

    expect(db.getFirstAsync).toHaveBeenCalledWith('SELECT 1');
    expect(SQLite.deleteDatabaseAsync).not.toHaveBeenCalled();
    expect(SQLite.openDatabaseSync).toHaveBeenCalledWith('prutasai.db');
  });

  test('deletes and recreates corrupt OPFS database on not a database error', async () => {
    const corruptDb = {
      getFirstAsync: jest.fn().mockRejectedValue(new Error('not a database')),
      closeAsync: jest.fn().mockResolvedValue(undefined),
    };
    const freshDb = {
      getFirstAsync: jest.fn().mockResolvedValue({ 1: 1 }),
      closeAsync: jest.fn().mockResolvedValue(undefined),
    };
    (SQLite.openDatabaseAsync as jest.Mock)
      .mockResolvedValueOnce(corruptDb)
      .mockResolvedValueOnce(freshDb);

    await prepareDatabase('prutasai.db');
    openDatabase();

    expect(SQLite.deleteDatabaseAsync).toHaveBeenCalledWith('prutasai.db');
    expect(freshDb.getFirstAsync).toHaveBeenCalledWith('SELECT 1');
    expect(SQLite.openDatabaseSync).toHaveBeenCalledWith('prutasai.db');
  });

  test('falls back to :memory: if recreated OPFS database still fails with not a database', async () => {
    const corruptDb = {
      getFirstAsync: jest.fn().mockRejectedValue(new Error('not a database')),
      closeAsync: jest.fn().mockResolvedValue(undefined),
    };
    const stillCorruptDb = {
      getFirstAsync: jest.fn().mockRejectedValue(new Error('not a database')),
      closeAsync: jest.fn().mockResolvedValue(undefined),
    };
    (SQLite.openDatabaseAsync as jest.Mock)
      .mockResolvedValueOnce(corruptDb)
      .mockResolvedValueOnce(stillCorruptDb);

    await prepareDatabase('prutasai.db');
    openDatabase();

    expect(SQLite.deleteDatabaseAsync).toHaveBeenCalledWith('prutasai.db');
    expect(SQLite.openDatabaseSync).toHaveBeenCalledWith(':memory:');
  });
});
