import { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity,
  TextInput,
  Modal
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import Toast from 'react-native-toast-message';

const faqs = [
  { id: 1, q: 'How do I make a swap?', a: 'Connect your wallet, select currencies, enter amount, and confirm.' },
  { id: 2, q: 'How long does it take?', a: 'Most swaps complete in 5-30 minutes depending on network.' },
  { id: 3, q: 'What are the fees?', a: 'We charge 0.5% service fee plus network fees.' },
  { id: 4, q: 'Is my crypto safe?', a: 'Yes! We are non-custodial and never hold your funds.' },
];

export default function SupportScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [ticketForm, setTicketForm] = useState({ email: '', subject: '', message: '' });

  const filteredFaqs = faqs.filter(f => 
    f.q.toLowerCase().includes(searchQuery.toLowerCase()) ||
    f.a.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const submitTicket = () => {
    if (!ticketForm.email || !ticketForm.subject || !ticketForm.message) {
      Toast.show({ type: 'error', text1: 'Please fill all fields' });
      return;
    }
    Toast.show({ type: 'success', text1: 'Ticket submitted!' });
    setShowTicketModal(false);
    setTicketForm({ email: '', subject: '', message: '' });
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>Help Center</Text>
        </View>

        {/* Search */}
        <View style={styles.searchContainer}>
          <Ionicons name="search" size={20} color="#64748b" style={styles.searchIcon} />
          <TextInput
            style={styles.searchInput}
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Search for answers..."
            placeholderTextColor="#64748b"
          />
        </View>

        {/* Quick Actions */}
        <View style={styles.actionsRow}>
          <TouchableOpacity 
            style={styles.actionBtn}
            onPress={() => setShowTicketModal(true)}
          >
            <View style={styles.actionIcon}>
              <Ionicons name="mail-outline" size={24} color="#3b82f6" />
            </View>
            <Text style={styles.actionText}>New Ticket</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn}>
            <View style={styles.actionIcon}>
              <Ionicons name="chatbubble-outline" size={24} color="#22c55e" />
            </View>
            <Text style={styles.actionText}>Live Chat</Text>
          </TouchableOpacity>
        </View>

        {/* FAQ Section */}
        <Text style={styles.sectionTitle}>Frequently Asked</Text>
        <View style={styles.faqList}>
          {filteredFaqs.map(faq => (
            <TouchableOpacity
              key={faq.id}
              style={styles.faqItem}
              onPress={() => setExpandedId(expandedId === faq.id ? null : faq.id)}
            >
              <View style={styles.faqHeader}>
                <Text style={styles.faqQuestion}>{faq.q}</Text>
                <Ionicons 
                  name={expandedId === faq.id ? "chevron-up" : "chevron-down"} 
                  size={20} 
                  color="#94a3b8" 
                />
              </View>
              {expandedId === faq.id && (
                <Text style={styles.faqAnswer}>{faq.a}</Text>
              )}
            </TouchableOpacity>
          ))}
        </View>

        {/* Contact Info */}
        <View style={styles.contactCard}>
          <Text style={styles.contactTitle}>Contact Us</Text>
          <View style={styles.contactItem}>
            <Ionicons name="mail" size={20} color="#94a3b8" />
            <Text style={styles.contactText}>support@swapcoin.io</Text>
          </View>
          <View style={styles.contactItem}>
            <Ionicons name="time" size={20} color="#94a3b8" />
            <Text style={styles.contactText}>24/7 Support Available</Text>
          </View>
        </View>
      </ScrollView>

      {/* Ticket Modal */}
      <Modal
        visible={showTicketModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowTicketModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Create Ticket</Text>
              <TouchableOpacity onPress={() => setShowTicketModal(false)}>
                <Ionicons name="close" size={24} color="#fff" />
              </TouchableOpacity>
            </View>

            <TextInput
              style={styles.modalInput}
              placeholder="Your Email"
              placeholderTextColor="#64748b"
              value={ticketForm.email}
              onChangeText={text => setTicketForm({...ticketForm, email: text})}
              keyboardType="email-address"
            />
            <TextInput
              style={styles.modalInput}
              placeholder="Subject"
              placeholderTextColor="#64748b"
              value={ticketForm.subject}
              onChangeText={text => setTicketForm({...ticketForm, subject: text})}
            />
            <TextInput
              style={[styles.modalInput, styles.messageInput]}
              placeholder="Describe your issue..."
              placeholderTextColor="#64748b"
              value={ticketForm.message}
              onChangeText={text => setTicketForm({...ticketForm, message: text})}
              multiline
              numberOfLines={4}
            />

            <TouchableOpacity style={styles.submitBtn} onPress={submitTicket}>
              <Text style={styles.submitText}>Submit Ticket</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  scrollView: {
    padding: 16,
  },
  header: {
    marginBottom: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1e293b',
    borderRadius: 12,
    paddingHorizontal: 16,
    marginBottom: 20,
  },
  searchIcon: {
    marginRight: 12,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 16,
    fontSize: 16,
    color: '#fff',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  actionBtn: {
    flex: 1,
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
  },
  actionIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#0f172a',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  actionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#fff',
    marginBottom: 12,
  },
  faqList: {
    marginBottom: 20,
  },
  faqItem: {
    backgroundColor: '#1e293b',
    borderRadius: 12,
    padding: 16,
    marginBottom: 10,
  },
  faqHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  faqQuestion: {
    fontSize: 15,
    fontWeight: '600',
    color: '#fff',
    flex: 1,
    marginRight: 8,
  },
  faqAnswer: {
    fontSize: 14,
    color: '#94a3b8',
    marginTop: 12,
    lineHeight: 20,
  },
  contactCard: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 20,
  },
  contactTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 16,
  },
  contactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  contactText: {
    fontSize: 14,
    color: '#94a3b8',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.8)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#1e293b',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 24,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  modalInput: {
    backgroundColor: '#0f172a',
    borderRadius: 12,
    padding: 16,
    fontSize: 15,
    color: '#fff',
    marginBottom: 12,
  },
  messageInput: {
    height: 100,
    textAlignVertical: 'top',
  },
  submitBtn: {
    backgroundColor: '#3b82f6',
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    marginTop: 8,
  },
  submitText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
});
