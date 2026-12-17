import { useEffect, useState } from 'react';
import { api, errorMessage } from '../../lib/api';
import { formatDate } from '../../lib/format';
import type { AdminUser } from '../../lib/adminTypes';
import type { Role } from '../../types';

export default function UsersTab({ currentUserId }: { currentUserId: string }) {
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = (): void => {
    api
      .get<{ users: AdminUser[] }>('/admin/users')
      .then((response) => setUsers(response.users))
      .catch((caught) => setError(errorMessage(caught)));
  };

  useEffect(load, []);

  const changeRole = async (user: AdminUser, role: Role): Promise<void> => {
    setBusyId(user.id);
    setError(null);
    try {
      await api.patch(`/admin/users/${user.id}`, { role });
      setUsers((current) => current.map((item) => (item.id === user.id ? { ...item, role } : item)));
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusyId(null);
    }
  };

  const removeUser = async (user: AdminUser): Promise<void> => {
    setBusyId(user.id);
    setError(null);
    try {
      await api.del(`/admin/users/${user.id}`);
      setUsers((current) => current.filter((item) => item.id !== user.id));
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="panel">
      <h3>Quản lý tài khoản ({users.length})</h3>
      {error && <div className="form-error" style={{ marginBottom: 12 }}>{error}</div>}
      {users.length === 0 ? (
        <div className="empty">Chưa có người dùng.</div>
      ) : (
        <div className="device-table-wrap">
          <table className="device-table">
            <thead>
              <tr>
                <th scope="col">Tên</th>
                <th scope="col">Email</th>
                <th scope="col">Quyền</th>
                <th scope="col">Cấu hình</th>
                <th scope="col">Ngày tạo</th>
                <th scope="col">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>{user.displayName}</td>
                  <td>{user.email}</td>
                  <td>
                    <select
                      className="input"
                      style={{ padding: '6px 8px', fontSize: '0.8rem' }}
                      value={user.role}
                      disabled={user.id === currentUserId || busyId === user.id}
                      onChange={(event) => void changeRole(user, event.target.value as Role)}
                      aria-label={`Quyền của ${user.displayName}`}
                    >
                      <option value="user">user</option>
                      <option value="admin">admin</option>
                    </select>
                  </td>
                  <td>{user.configCount}</td>
                  <td>{formatDate(user.createdAt)}</td>
                  <td>
                    <button
                      type="button"
                      className="icon-btn is-danger"
                      disabled={user.id === currentUserId || busyId === user.id}
                      onClick={() => void removeUser(user)}
                    >
                      Xóa
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
