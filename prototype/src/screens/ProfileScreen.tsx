import { useCallback, useEffect, useState } from 'react';
import { useApp } from '../app/store';
import { api, connectSwiggyFlow } from '../app/api';
import { COMMUNITIES } from '../app/data';
import Avatar from '../components/Avatar';
import Btn from '../components/Btn';
import Icon, { type IconName } from '../components/Icon';
import Sheet from '../components/Sheet';
import TabBar from '../components/TabBar';

type ServerRow = {
  domain: 'food' | 'instamart' | 'dineout' | 'scenes';
  label: string;
  endpoint: string;
  advertisedTools: number;
  status: 'live' | 'disconnected' | 'error';
  discoveredTools: string[];
};

/** Menu tab — identity, live Swiggy Builders Club MCP ecosystem hub, and shortcuts. */
export default function ProfileScreen() {
  const { state, go, signOut, notify } = useApp();
  const joined = COMMUNITIES.filter((community) => state.communities.includes(community.id));
  const pendingShop = state.shopping.filter((i) => !i.purchased).length;

  const [streak, setStreak] = useState(0);
  const [connected, setConnected] = useState(false);
  const [servers, setServers] = useState<ServerRow[]>([]);
  const [connecting, setConnecting] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const monthText = new Date().toLocaleString('en-IN', { month: 'long', year: 'numeric' });

  const loadMeta = useCallback(async () => {
    try {
      const [eco, logRes] = await Promise.all([api.swiggyEcosystem(), api.logs(31)]);
      setConnected(eco.connected);
      setServers(eco.servers);
      if (logRes.streak > 0) setStreak(logRes.streak);
    } catch {
      /* fallback safely */
    }
  }, []);

  useEffect(() => {
    void loadMeta();
  }, [loadMeta]);

  const handleSignOut = async () => {
    await api.logout();
    signOut();
  };

  const handleDeleteAccount = async () => {
    setDeleting(true);
    try {
      await api.deleteAccount();
      setPrivacyOpen(false);
      signOut();
      notify('Account and all data deleted', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not delete the account');
    } finally {
      setDeleting(false);
    }
  };

  const toggleSwiggy = async () => {
    if (connected) {
      await api.disconnectSwiggy();
      setConnected(false);
      notify('Disconnected Swiggy session', 'info');
      void loadMeta();
      return;
    }
    setConnecting(true);
    try {
      notify('Approve access in Swiggy tab', 'info');
      const ok = await connectSwiggyFlow();
      if (ok) {
        notify('Swiggy MCP connected across all 4 servers', 'success');
        await loadMeta();
      } else {
        notify('Waiting for Swiggy approval');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Could not connect Swiggy');
    } finally {
      setConnecting(false);
    }
  };

  const rows: { icon: IconName; label: string; meta: string; action: 'shoplist' | 'articles' | 'track' | 'communities' | 'monthly' | 'receipt' }[] = [
    { icon: 'list', label: 'Shop list', meta: `${pendingShop} items to buy · send to Instamart`, action: 'shoplist' },
    { icon: 'star', label: 'Monthly savings receipt', meta: 'Rupees saved & 9:16 share card', action: 'receipt' },
    { icon: 'flame', label: 'Your streaks & logs', meta: `${streak} day streak · daily/weekly log`, action: 'track' },
    { icon: 'clock', label: 'Monthly log', meta: monthText, action: 'monthly' },
    { icon: 'book', label: 'Learn', meta: '3 short reads', action: 'articles' },
    { icon: 'grid', label: 'Your communities', meta: `${joined.length} joined`, action: 'communities' },
  ];

  return (
    <div className="scene">
      <div className="statusbar">
        <span>9:41</span>
        <span className="statusbar__right">
          <i className="sig" />
          <i className="wifi" />
          <i className="batt" />
        </span>
      </div>

      <div className="body">
        <header className="profile__head pad">
          <Avatar size={64} />
          <div>
            <h1 className="h1">{state.userName}</h1>
            <p className="micro">Student Kitchen · {monthText}</p>
          </div>
        </header>

        <div className="pad">
          <div className="profile__stats">
            <div>
              <span className="profile__stat">{state.loggedMeals}</span>
              <span className="micro">meals today</span>
            </div>
            <div>
              <span className="profile__stat">{streak}</span>
              <span className="micro">day streak</span>
            </div>
            <div>
              <span className="profile__stat">{state.stock.filter((item) => item.available).length}</span>
              <span className="micro">ingredients</span>
            </div>
          </div>
        </div>

        <div className="pad section">
          <div
            style={{
              padding: 14,
              borderRadius: 12,
              background: '#1d1b1a',
              color: '#fff',
              display: 'grid',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="micro" style={{ color: 'var(--lime)', fontWeight: 800 }}>
                Swiggy ecosystem
              </span>
              <span className="micro" style={{ color: connected ? 'var(--lime)' : 'rgba(255,255,255,0.68)' }}>
                {connected ? '● Connected' : '4 services ready'}
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
              {(servers.length > 0
                ? servers
                : [
                    { domain: 'food', label: 'Swiggy Food', advertisedTools: 20, status: 'disconnected', discoveredTools: [] },
                    { domain: 'instamart', label: 'Instamart', advertisedTools: 16, status: 'disconnected', discoveredTools: [] },
                    { domain: 'dineout', label: 'Dineout', advertisedTools: 11, status: 'disconnected', discoveredTools: [] },
                    { domain: 'scenes', label: 'Scenes', advertisedTools: 15, status: 'disconnected', discoveredTools: [] },
                  ]
              ).map((s) => (
                <div
                  key={s.domain}
                  style={{
                    padding: '7px 9px',
                    borderRadius: 8,
                    background: 'rgba(255,255,255,0.08)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                >
                  <span>{s.label}</span>
                  <span style={{ color: s.status === 'live' ? 'var(--lime)' : 'rgba(255,255,255,0.65)' }}>
                    {s.discoveredTools.length || s.advertisedTools}
                  </span>
                </div>
              ))}
            </div>
            <Btn size="sm" variant={connected ? 'secondary' : 'primary'} onClick={() => void toggleSwiggy()} disabled={connecting}>
              {connected ? 'Disconnect Swiggy' : connecting ? 'Connecting…' : 'Connect Swiggy'}
            </Btn>
          </div>
        </div>

        <div className="pad section">
          <div className="profile__chips">
            {joined.map((community) => (
              <span className="chip chip--static" key={community.id}>
                {community.name}
              </span>
            ))}
            <button type="button" className="chip" onClick={() => go('planPick')}>
              + Add
            </button>
          </div>
        </div>

        <div className="pad section">
          <div className="menu">
            {rows.map((row) => (
              <button type="button" key={row.label} className="menu__row" onClick={() => go(row.action)}>
                <span className="menu__icon">
                  <Icon name={row.icon} size={17} />
                </span>
                <span className="menu__label">
                  <span className="menu__title">{row.label}</span>
                  <span className="micro">{row.meta}</span>
                </span>
                <Icon name="chevron-right" size={15} />
              </button>
            ))}
          </div>
        </div>

        <div className="pad section">
          <div className="menu">
            <button type="button" className="menu__row" onClick={() => setPrivacyOpen(true)}>
              <span className="menu__icon">
                <Icon name="settings" size={17} />
              </span>
              <span className="menu__label">
                <span className="menu__title">Privacy &amp; data</span>
                <span className="micro">Delete scans, export or erase your account</span>
              </span>
              <Icon name="chevron-right" size={15} />
            </button>
            <button type="button" className="menu__row menu__row--danger" onClick={() => void handleSignOut()}>
              <span className="menu__icon">
                <Icon name="logout" size={17} />
              </span>
              <span className="menu__label">
                <span className="menu__title">Sign out</span>
                <span className="micro">You can log back in any time</span>
              </span>
            </button>
          </div>
        </div>

        <p className="micro profile__version">Cook in · v1.0</p>
      </div>

      <TabBar active="profile" />
      <div className="homebar" />

      {privacyOpen ? (
        <Sheet title="Privacy & data" onClose={() => setPrivacyOpen(false)}>
          <p className="small">
            Swiggy tokens are sealed with AES-256-GCM. Fridge photos are sent for one scan and never stored.
            Deleting your account erases your pantry, logs, plan and Swiggy session immediately — this cannot
            be undone.
          </p>
          <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
            <Btn block variant="secondary" size="sm" onClick={() => setPrivacyOpen(false)}>
              Keep my account
            </Btn>
            <Btn block size="sm" onClick={() => void handleDeleteAccount()} disabled={deleting}>
              {deleting ? 'Deleting everything…' : 'Delete my account and all data'}
            </Btn>
          </div>
        </Sheet>
      ) : null}
    </div>
  );
}
