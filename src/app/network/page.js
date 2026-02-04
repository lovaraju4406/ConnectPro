'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';
import { Users, UserPlus, UserCheck, UserX, Search } from 'lucide-react';
import Link from 'next/link';

export default function NetworkPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('connections');
  const [connections, setConnections] = useState([]);
  const [requests, setRequests] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user, activeTab]);

  const fetchData = async () => {
    try {
      setLoading(true);
      
      if (activeTab === 'connections') {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/connections/${user.uid}?status=accepted`
        );
        const data = await response.json();
        setConnections(data);
      } else if (activeTab === 'requests') {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/connections/${user.uid}/requests`
        );
        const data = await response.json();
        setRequests(data);
      } else if (activeTab === 'suggestions') {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/connections/${user.uid}/suggestions?limit=20`
        );
        const data = await response.json();
        setSuggestions(data);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleConnect = async (userId) => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/connections/request`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            senderId: user.uid,
            receiverId: userId,
            message: 'I would like to connect with you!'
          })
        }
      );

      if (response.ok) {
        alert('Connection request sent!');
        fetchData();
      }
    } catch (error) {
      console.error('Error sending connection request:', error);
    }
  };

  const handleAccept = async (connectionId) => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/connections/${connectionId}/accept`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: user.uid })
        }
      );

      if (response.ok) {
        alert('Connection accepted!');
        fetchData();
      }
    } catch (error) {
      console.error('Error accepting connection:', error);
    }
  };

  const handleReject = async (connectionId) => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/connections/${connectionId}/reject`,
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: user.uid })
        }
      );

      if (response.ok) {
        alert('Connection rejected');
        fetchData();
      }
    } catch (error) {
      console.error('Error rejecting connection:', error);
    }
  };

  const handleRemove = async (otherUserId) => {
    if (!confirm('Are you sure you want to remove this connection?')) return;

    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/connections/remove/${user.uid}/${otherUserId}`,
        { method: 'DELETE' }
      );

      if (response.ok) {
        alert('Connection removed');
        fetchData();
      }
    } catch (error) {
      console.error('Error removing connection:', error);
    }
  };

  const filteredData = () => {
    let data = [];
    if (activeTab === 'connections') data = connections;
    else if (activeTab === 'requests') data = requests;
    else if (activeTab === 'suggestions') data = suggestions;

    if (!searchQuery) return data;

    return data.filter(item => {
      const name = item.user?.name || item.sender?.name || item.name || '';
      return name.toLowerCase().includes(searchQuery.toLowerCase());
    });
  };

  if (!user) {
    router.push('/auth/login');
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50">
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-6">My Network</h1>

          {/* Tabs */}
          <div className="flex gap-4 border-b mb-6">
            <button
              onClick={() => setActiveTab('connections')}
              className={`pb-4 px-4 font-medium transition ${
                activeTab === 'connections'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <div className="flex items-center gap-2">
                <UserCheck className="w-5 h-5" />
                Connections
                {connections.length > 0 && (
                  <span className="px-2 py-0.5 bg-blue-100 text-blue-600 rounded-full text-sm">
                    {connections.length}
                  </span>
                )}
              </div>
            </button>

            <button
              onClick={() => setActiveTab('requests')}
              className={`pb-4 px-4 font-medium transition ${
                activeTab === 'requests'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                Requests
                {requests.length > 0 && (
                  <span className="px-2 py-0.5 bg-blue-100 text-blue-600 rounded-full text-sm">
                    {requests.length}
                  </span>
                )}
              </div>
            </button>

            <button
              onClick={() => setActiveTab('suggestions')}
              className={`pb-4 px-4 font-medium transition ${
                activeTab === 'suggestions'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <div className="flex items-center gap-2">
                <UserPlus className="w-5 h-5" />
                Suggestions
              </div>
            </button>
          </div>

          {/* Search */}
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder={`Search ${activeTab}...`}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
        </div>

        {/* Content */}
        {loading ? (
          <div className="text-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredData().length === 0 ? (
              <div className="col-span-full text-center py-12">
                <p className="text-gray-600">No {activeTab} found</p>
              </div>
            ) : (
              filteredData().map((item) => {
                const person = item.user || item.sender || item;
                
                return (
                  <div
                    key={item._id || person.firebaseUid}
                    className="bg-white rounded-lg shadow-sm p-6"
                  >
                    <Link
                      href={`/profile/${person.firebaseUid}`}
                      className="flex flex-col items-center text-center"
                    >
                      {person.profilePicture ? (
                        <img
                          src={person.profilePicture}
                          alt={person.name}
                          className="w-20 h-20 rounded-full object-cover mb-4"
                        />
                      ) : (
                        <div className="w-20 h-20 rounded-full bg-blue-600 flex items-center justify-center text-white text-2xl font-semibold mb-4">
                          {person.name?.charAt(0).toUpperCase()}
                        </div>
                      )}

                      <h3 className="font-semibold text-gray-900 mb-1">
                        {person.name}
                      </h3>
                      <p className="text-sm text-gray-600 mb-2">
                        {person.headline || person.bio || person.email}
                      </p>

                      {item.mutualConnections > 0 && (
                        <p className="text-xs text-gray-500 mb-4">
                          {item.mutualConnections} mutual connection{item.mutualConnections !== 1 ? 's' : ''}
                        </p>
                      )}
                    </Link>

                    {/* Action Buttons */}
                    <div className="mt-4 flex gap-2">
                      {activeTab === 'connections' && (
                        <>
                          <Link
                            href={`/messaging?userId=${person.firebaseUid}`}
                            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition text-center text-sm"
                          >
                            Message
                          </Link>
                          <button
                            onClick={() => handleRemove(person.firebaseUid)}
                            className="px-4 py-2 border border-red-300 text-red-600 rounded-lg hover:bg-red-50 transition text-sm"
                          >
                            <UserX className="w-4 h-4" />
                          </button>
                        </>
                      )}

                      {activeTab === 'requests' && (
                        <>
                          <button
                            onClick={() => handleAccept(item._id)}
                            className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm"
                          >
                            Accept
                          </button>
                          <button
                            onClick={() => handleReject(item._id)}
                            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition text-sm"
                          >
                            Decline
                          </button>
                        </>
                      )}

                      {activeTab === 'suggestions' && (
                        <button
                          onClick={() => handleConnect(person.firebaseUid)}
                          className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition text-sm flex items-center justify-center gap-2"
                        >
                          <UserPlus className="w-4 h-4" />
                          Connect
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>
    </div>
  );
}